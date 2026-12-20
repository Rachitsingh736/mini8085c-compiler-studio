from __future__ import annotations

from dataclasses import dataclass, field

from ..assembler.instruction_set import lookup_opcode

PARITY_TABLE = [1 if bin(i).count("1") % 2 == 0 else 0 for i in range(256)]

VECTORS = {
    "TRAP": 0x0024,
    "RST7.5": 0x003C,
    "RST6.5": 0x0034,
    "RST5.5": 0x002C,
    "INTR": 0x0000,
}


class CpuError(Exception):
    pass


@dataclass
class Flags:
    s: int = 0
    z: int = 0
    ac: int = 0
    p: int = 0
    cy: int = 0

    def pack(self) -> int:
        return (
            ((self.s & 1) << 7)
            | ((self.z & 1) << 6)
            | ((self.ac & 1) << 4)
            | ((self.p & 1) << 2)
            | (1 << 1)
            | (self.cy & 1)
        )

    def unpack(self, value: int) -> None:
        self.s = (value >> 7) & 1
        self.z = (value >> 6) & 1
        self.ac = (value >> 4) & 1
        self.p = (value >> 2) & 1
        self.cy = value & 1

    def set_szp(self, result: int) -> None:
        r = result & 0xFF
        self.s = (r >> 7) & 1
        self.z = 1 if r == 0 else 0
        self.p = PARITY_TABLE[r]


@dataclass
class Cpu:
    a: int = 0
    b: int = 0
    c: int = 0
    d: int = 0
    e: int = 0
    h: int = 0
    l: int = 0
    pc: int = 0
    sp: int = 0xFFFF
    flags: Flags = field(default_factory=Flags)
    memory: bytearray = field(default_factory=lambda: bytearray(65536))
    ports_out: dict[int, int] = field(default_factory=dict)
    ports_in: dict[int, int] = field(default_factory=dict)
    halted: bool = False
    ie: bool = False
    ie_pending: bool = False
    interrupt_masks: int = 0b111  # bits 0=M5.5 1=M6.5 2=M7.5, 1=masked
    rst75_latch: bool = False
    rst75_pin: bool = False
    rst65_pin: bool = False
    rst55_pin: bool = False
    trap_pin: bool = False
    trap_ff: bool = False
    sod: int = 0
    sid: int = 0
    instructions: int = 0
    tstates: int = 0
    mem_reads: int = 0
    mem_writes: int = 0
    io_ops: int = 0
    last_write: tuple[int, int] | None = None
    last_io: dict | None = None
    last_instruction: dict | None = None
    last_explanation: str = ""
    changed_regs: set[str] = field(default_factory=set)
    changed_flags: set[str] = field(default_factory=set)
    memory_changed: set[int] = field(default_factory=set)
    origin: int = 0
    program_image: dict[int, int] = field(default_factory=dict)

    @property
    def led(self) -> int:
        return self.ports_out.get(0x03, 0) & 0xFF

    def reset(self, reload: bool = True) -> None:
        self.a = self.b = self.c = self.d = self.e = self.h = self.l = 0
        self.pc = self.origin
        self.sp = 0xFFFF
        self.flags = Flags()
        self.halted = False
        self.ie = False
        self.ie_pending = False
        self.interrupt_masks = 0b111
        self.rst75_latch = False
        self.instructions = 0
        self.tstates = 0
        self.mem_reads = 0
        self.mem_writes = 0
        self.io_ops = 0
        self.last_write = None
        self.last_io = None
        self.last_instruction = None
        self.last_explanation = ""
        self.changed_regs.clear()
        self.changed_flags.clear()
        if reload:
            self.memory[:] = bytearray(65536)
            self.memory_changed.clear()
            self.ports_out.clear()
            for addr, val in self.program_image.items():
                self.memory[addr & 0xFFFF] = val & 0xFF

    def load(self, image: dict[int, int], origin: int = 0) -> None:
        self.origin = origin
        self.program_image = dict(image)
        self.reset(reload=True)
        self.pc = origin

    def read(self, addr: int) -> int:
        self.mem_reads += 1
        return self.memory[addr & 0xFFFF]

    def write(self, addr: int, value: int) -> None:
        addr &= 0xFFFF
        self.memory[addr] = value & 0xFF
        self.mem_writes += 1
        self.last_write = (addr, value & 0xFF)
        self.memory_changed.add(addr)

    def fetch(self) -> int:
        value = self.read(self.pc)
        self.pc = (self.pc + 1) & 0xFFFF
        return value

    def fetch16(self) -> int:
        lo = self.fetch()
        hi = self.fetch()
        return lo | (hi << 8)

    def pair(self, name: str) -> int:
        if name == "BC":
            return ((self.b & 0xFF) << 8) | (self.c & 0xFF)
        if name == "DE":
            return ((self.d & 0xFF) << 8) | (self.e & 0xFF)
        if name == "HL":
            return ((self.h & 0xFF) << 8) | (self.l & 0xFF)
        if name == "SP":
            return self.sp & 0xFFFF
        if name == "PSW":
            return ((self.a & 0xFF) << 8) | self.flags.pack()
        raise CpuError(name)

    def set_pair(self, name: str, value: int) -> None:
        value &= 0xFFFF
        if name == "BC":
            self.b, self.c = (value >> 8) & 0xFF, value & 0xFF
        elif name == "DE":
            self.d, self.e = (value >> 8) & 0xFF, value & 0xFF
        elif name == "HL":
            self.h, self.l = (value >> 8) & 0xFF, value & 0xFF
        elif name == "SP":
            self.sp = value
        elif name == "PSW":
            self.a = (value >> 8) & 0xFF
            self.flags.unpack(value & 0xFF)

    def get_reg(self, r: str) -> int:
        if r == "A":
            return self.a
        if r == "B":
            return self.b
        if r == "C":
            return self.c
        if r == "D":
            return self.d
        if r == "E":
            return self.e
        if r == "H":
            return self.h
        if r == "L":
            return self.l
        if r == "M":
            return self.read(self.pair("HL"))
        raise CpuError(f"Unknown register {r}")

    def set_reg(self, r: str, value: int) -> None:
        value &= 0xFF
        if r == "A":
            self.a = value
        elif r == "B":
            self.b = value
        elif r == "C":
            self.c = value
        elif r == "D":
            self.d = value
        elif r == "E":
            self.e = value
        elif r == "H":
            self.h = value
        elif r == "L":
            self.l = value
        elif r == "M":
            self.write(self.pair("HL"), value)
        else:
            raise CpuError(f"Unknown register {r}")

    def snapshot_regs(self) -> dict[str, int]:
        return {
            "A": self.a, "B": self.b, "C": self.c, "D": self.d, "E": self.e,
            "H": self.h, "L": self.l, "PC": self.pc, "SP": self.sp,
            "PSW": self.flags.pack(),
        }

    def snapshot_flags(self) -> dict[str, int]:
        return {"S": self.flags.s, "Z": self.flags.z, "AC": self.flags.ac, "P": self.flags.p, "CY": self.flags.cy}

    def condition(self, cc: str) -> bool:
        f = self.flags
        return {
            "NZ": f.z == 0,
            "Z": f.z == 1,
            "NC": f.cy == 0,
            "C": f.cy == 1,
            "PO": f.p == 0,
            "PE": f.p == 1,
            "P": f.s == 0,
            "M": f.s == 1,
        }[cc]

    def add8(self, x: int, y: int, cy: int = 0) -> int:
        res = x + y + cy
        self.flags.cy = 1 if res > 0xFF else 0
        self.flags.ac = 1 if ((x & 0x0F) + (y & 0x0F) + cy) > 0x0F else 0
        self.flags.set_szp(res)
        return res & 0xFF

    def sub8(self, x: int, y: int, cy: int = 0) -> int:
        res = x - y - cy
        self.flags.cy = 1 if res < 0 else 0
        self.flags.ac = 1 if ((x & 0x0F) - (y & 0x0F) - cy) < 0 else 0
        self.flags.set_szp(res)
        return res & 0xFF

    def logic_and(self, x: int, y: int) -> int:
        res = x & y
        self.flags.cy = 0
        self.flags.ac = 1  # 8085 ANA/ANI set AC
        self.flags.set_szp(res)
        return res

    def logic_or(self, x: int, y: int) -> int:
        res = x | y
        self.flags.cy = 0
        self.flags.ac = 0
        self.flags.set_szp(res)
        return res

    def logic_xor(self, x: int, y: int) -> int:
        res = x ^ y
        self.flags.cy = 0
        self.flags.ac = 0
        self.flags.set_szp(res)
        return res

    def push16(self, value: int) -> None:
        self.sp = (self.sp - 1) & 0xFFFF
        self.write(self.sp, (value >> 8) & 0xFF)
        self.sp = (self.sp - 1) & 0xFFFF
        self.write(self.sp, value & 0xFF)

    def pop16(self) -> int:
        lo = self.read(self.sp)
        self.sp = (self.sp + 1) & 0xFFFF
        hi = self.read(self.sp)
        self.sp = (self.sp + 1) & 0xFFFF
        return lo | (hi << 8)

    def raise_interrupt(self, name: str) -> None:
        if name == "TRAP":
            self.trap_pin = True
        elif name == "RST7.5":
            self.rst75_pin = True
            self.rst75_latch = True
        elif name == "RST6.5":
            self.rst65_pin = True
        elif name == "RST5.5":
            self.rst55_pin = True
        else:
            raise CpuError(f"Unknown interrupt {name}")

    def clear_interrupt(self, name: str) -> None:
        if name == "TRAP":
            self.trap_pin = False
            self.trap_ff = False
        elif name == "RST7.5":
            self.rst75_pin = False
        elif name == "RST6.5":
            self.rst65_pin = False
        elif name == "RST5.5":
            self.rst55_pin = False

    def _service_interrupts(self) -> bool:
        if self.trap_pin and not self.trap_ff:
            self.trap_ff = True
            self._accept_interrupt(VECTORS["TRAP"])
            return True
        if not self.ie:
            return False
        if self.rst75_latch and (self.interrupt_masks & 0b100) == 0:
            self.rst75_latch = False
            self._accept_interrupt(VECTORS["RST7.5"])
            return True
        if self.rst65_pin and (self.interrupt_masks & 0b010) == 0:
            self._accept_interrupt(VECTORS["RST6.5"])
            return True
        if self.rst55_pin and (self.interrupt_masks & 0b001) == 0:
            self._accept_interrupt(VECTORS["RST5.5"])
            return True
        return False

    def _accept_interrupt(self, vector: int) -> None:
        self.ie = False
        self.ie_pending = False
        self.halted = False
        self.push16(self.pc)
        self.pc = vector
        self.tstates += 12
        self.last_explanation = f"Accepted interrupt vector {vector:04X}H; PC was pushed and IE cleared."

    def step(self) -> dict:
        if self.halted:
            return self.state_dict()
        before_regs = self.snapshot_regs()
        before_flags = self.snapshot_flags()
        self.changed_regs.clear()
        self.changed_flags.clear()
        self.last_write = None
        self.last_io = None

        if self.ie_pending:
            self.ie = True
            self.ie_pending = False

        if self._service_interrupts():
            self.instructions += 1
            return self._finish_step(before_regs, before_flags)

        opcode_addr = self.pc
        opcode = self.fetch()
        spec = lookup_opcode(opcode)
        if spec is None:
            raise CpuError(f"Unsupported opcode {opcode:02X}H at {opcode_addr:04X}H")
        group = spec["group"]
        operand = spec.get("operand")
        taken = False
        explanation = spec.get("description", "")

        if group == "nop":
            explanation = "NOP performed no operation."
        elif group == "hlt":
            self.halted = True
            explanation = "HLT stopped instruction execution."
        elif group == "ei":
            self.ie_pending = True
            explanation = "EI will enable interrupts after the next instruction."
        elif group == "di":
            self.ie = False
            self.ie_pending = False
            explanation = "DI disabled maskable interrupts."
        elif group == "mov_rr":
            dst, src = operand.split(",")
            self.set_reg(dst, self.get_reg(src))
            explanation = f"MOV {dst},{src} copied register {src} into {dst}."
        elif group == "mov_rm":
            dst = operand.split(",")[0]
            self.set_reg(dst, self.get_reg("M"))
            explanation = f"MOV {dst},M loaded memory at HL into {dst}."
        elif group == "mov_mr":
            src = operand.split(",")[1]
            self.set_reg("M", self.get_reg(src))
            explanation = f"MOV M,{src} stored {src} at the address in HL."
        elif group == "mvi_r":
            self.set_reg(operand, self.fetch())
            explanation = f"MVI {operand} loaded an immediate byte into register {operand}."
        elif group == "mvi_m":
            self.set_reg("M", self.fetch())
            explanation = "MVI M stored an immediate byte at the address in HL."
        elif group == "lxi":
            self.set_pair(operand, self.fetch16())
            explanation = f"LXI loaded a 16-bit immediate into {operand}."
        elif group == "lda":
            addr = self.fetch16()
            self.a = self.read(addr)
            explanation = f"LDA loaded A from memory address {addr:04X}H."
        elif group == "sta":
            addr = self.fetch16()
            self.write(addr, self.a)
            explanation = f"STA stored A into memory address {addr:04X}H."
        elif group == "lhld":
            addr = self.fetch16()
            self.l = self.read(addr)
            self.h = self.read((addr + 1) & 0xFFFF)
            explanation = f"LHLD loaded HL from {addr:04X}H."
        elif group == "shld":
            addr = self.fetch16()
            self.write(addr, self.l)
            self.write((addr + 1) & 0xFFFF, self.h)
            explanation = f"SHLD stored HL at {addr:04X}H."
        elif group == "ldax":
            self.a = self.read(self.pair(operand))
            explanation = f"LDAX loaded A from the address in {operand}."
        elif group == "stax":
            self.write(self.pair(operand), self.a)
            explanation = f"STAX stored A at the address in {operand}."
        elif group == "inx":
            self.set_pair(operand, self.pair(operand) + 1)
            explanation = f"INX incremented register pair {operand}."
        elif group == "dcx":
            self.set_pair(operand, self.pair(operand) - 1)
            explanation = f"DCX decremented register pair {operand}."
        elif group == "inr_r":
            r = self.get_reg(operand)
            cy = self.flags.cy
            self.set_reg(operand, self.add8(r, 1, 0))
            self.flags.cy = cy
            explanation = f"INR {operand} incremented the register without changing CY."
        elif group == "dcr_r":
            r = self.get_reg(operand)
            cy = self.flags.cy
            self.set_reg(operand, self.sub8(r, 1, 0))
            self.flags.cy = cy
            explanation = f"DCR {operand} decremented the register without changing CY."
        elif group == "inr_m":
            r = self.get_reg("M")
            cy = self.flags.cy
            self.set_reg("M", self.add8(r, 1, 0))
            self.flags.cy = cy
            explanation = "INR M incremented the memory byte at HL without changing CY."
        elif group == "dcr_m":
            r = self.get_reg("M")
            cy = self.flags.cy
            self.set_reg("M", self.sub8(r, 1, 0))
            self.flags.cy = cy
            explanation = "DCR M decremented the memory byte at HL without changing CY."
        elif group == "add_r":
            self.a = self.add8(self.a, self.get_reg(operand))
            explanation = f"ADD {operand} added register {operand} to A and updated arithmetic flags."
        elif group == "add_m":
            self.a = self.add8(self.a, self.get_reg("M"))
            explanation = "ADD M added the memory byte at HL to A."
        elif group == "adi":
            self.a = self.add8(self.a, self.fetch())
            explanation = "ADI added an immediate byte to A."
        elif group == "adc_r":
            self.a = self.add8(self.a, self.get_reg(operand), self.flags.cy)
            explanation = f"ADC {operand} added {operand} and CY to A."
        elif group == "adc_m":
            self.a = self.add8(self.a, self.get_reg("M"), self.flags.cy)
            explanation = "ADC M added memory and CY to A."
        elif group == "aci":
            self.a = self.add8(self.a, self.fetch(), self.flags.cy)
            explanation = "ACI added an immediate byte and CY to A."
        elif group == "sub_r":
            self.a = self.sub8(self.a, self.get_reg(operand))
            explanation = f"SUB {operand} subtracted register {operand} from A."
        elif group == "sub_m":
            self.a = self.sub8(self.a, self.get_reg("M"))
            explanation = "SUB M subtracted the memory byte at HL from A."
        elif group == "sui":
            self.a = self.sub8(self.a, self.fetch())
            explanation = "SUI subtracted an immediate byte from A."
        elif group == "sbb_r":
            self.a = self.sub8(self.a, self.get_reg(operand), self.flags.cy)
            explanation = f"SBB {operand} subtracted {operand} and CY from A."
        elif group == "sbb_m":
            self.a = self.sub8(self.a, self.get_reg("M"), self.flags.cy)
            explanation = "SBB M subtracted memory and CY from A."
        elif group == "sbi":
            self.a = self.sub8(self.a, self.fetch(), self.flags.cy)
            explanation = "SBI subtracted an immediate byte and CY from A."
        elif group == "ana_r":
            self.a = self.logic_and(self.a, self.get_reg(operand))
            explanation = f"ANA {operand} bitwise-ANDed {operand} into A. CY was cleared and AC set."
        elif group == "ana_m":
            self.a = self.logic_and(self.a, self.get_reg("M"))
            explanation = "ANA M bitwise-ANDed memory into A."
        elif group == "ani":
            self.a = self.logic_and(self.a, self.fetch())
            explanation = "ANI bitwise-ANDed an immediate into A."
        elif group == "ora_r":
            self.a = self.logic_or(self.a, self.get_reg(operand))
            explanation = f"ORA {operand} bitwise-ORed {operand} into A. CY and AC were cleared."
        elif group == "ora_m":
            self.a = self.logic_or(self.a, self.get_reg("M"))
            explanation = "ORA M bitwise-ORed memory into A."
        elif group == "ori":
            self.a = self.logic_or(self.a, self.fetch())
            explanation = "ORI bitwise-ORed an immediate into A."
        elif group == "xra_r":
            self.a = self.logic_xor(self.a, self.get_reg(operand))
            explanation = f"XRA {operand} bitwise-XORed {operand} into A."
        elif group == "xra_m":
            self.a = self.logic_xor(self.a, self.get_reg("M"))
            explanation = "XRA M bitwise-XORed memory into A."
        elif group == "xri":
            self.a = self.logic_xor(self.a, self.fetch())
            explanation = "XRI bitwise-XORed an immediate into A."
        elif group == "cmp_r":
            self.sub8(self.a, self.get_reg(operand))
            explanation = f"CMP {operand} compared A with {operand} by subtraction without changing A."
        elif group == "cmp_m":
            self.sub8(self.a, self.get_reg("M"))
            explanation = "CMP M compared A with memory without changing A."
        elif group == "cpi":
            self.sub8(self.a, self.fetch())
            explanation = "CPI compared A with an immediate without changing A."
        elif group == "jmp":
            self.pc = self.fetch16()
            explanation = "JMP loaded PC with the target address."
        elif group == "jmp_cc":
            addr = self.fetch16()
            if self.condition(operand):
                self.pc = addr
                taken = True
                explanation = f"Conditional jump {spec['mnemonic']} was taken."
            else:
                explanation = f"Conditional jump {spec['mnemonic']} was not taken."
        elif group == "call":
            addr = self.fetch16()
            self.push16(self.pc)
            self.pc = addr
            explanation = "CALL pushed the return address and jumped."
        elif group == "call_cc":
            addr = self.fetch16()
            if self.condition(operand):
                self.push16(self.pc)
                self.pc = addr
                taken = True
                explanation = f"{spec['mnemonic']} was taken; return address pushed."
            else:
                explanation = f"{spec['mnemonic']} was not taken."
        elif group == "ret":
            self.pc = self.pop16()
            explanation = "RET popped PC from the stack."
        elif group == "ret_cc":
            if self.condition(operand):
                self.pc = self.pop16()
                taken = True
                explanation = f"{spec['mnemonic']} was taken; PC popped from the stack."
            else:
                explanation = f"{spec['mnemonic']} was not taken."
        elif group == "rst":
            self.push16(self.pc)
            self.pc = int(operand) * 8
            explanation = f"RST {operand} called restart vector {int(operand) * 8:04X}H."
        elif group == "push":
            self.push16(self.pair(operand))
            explanation = f"PUSH {operand} wrote the register pair onto the stack."
        elif group == "pop":
            self.set_pair(operand, self.pop16())
            explanation = f"POP {operand} loaded the register pair from the stack."
        elif group == "in":
            port = self.fetch()
            self.a = self.ports_in.get(port, 0) & 0xFF
            self.io_ops += 1
            self.last_io = {"dir": "IN", "port": port, "value": self.a}
            explanation = f"IN {port:02X}H loaded A from input port {port:02X}H."
        elif group == "out":
            port = self.fetch()
            self.ports_out[port] = self.a & 0xFF
            self.io_ops += 1
            self.last_io = {"dir": "OUT", "port": port, "value": self.a & 0xFF}
            explanation = f"OUT {port:02X}H wrote A={self.a:02X}H to output port {port:02X}H."
        elif group == "cma":
            self.a = (~self.a) & 0xFF
            explanation = "CMA complemented the accumulator. Flags were not changed."
        elif group == "cmc":
            self.flags.cy ^= 1
            explanation = "CMC complemented the carry flag."
        elif group == "stc":
            self.flags.cy = 1
            explanation = "STC set the carry flag."
        elif group == "rlc":
            cy = (self.a >> 7) & 1
            self.a = ((self.a << 1) | cy) & 0xFF
            self.flags.cy = cy
            explanation = "RLC rotated A left; bit 7 moved into CY and bit 0."
        elif group == "rrc":
            cy = self.a & 1
            self.a = ((self.a >> 1) | (cy << 7)) & 0xFF
            self.flags.cy = cy
            explanation = "RRC rotated A right; bit 0 moved into CY and bit 7."
        elif group == "ral":
            cy = (self.a >> 7) & 1
            self.a = ((self.a << 1) | self.flags.cy) & 0xFF
            self.flags.cy = cy
            explanation = "RAL rotated A left through carry."
        elif group == "rar":
            cy = self.a & 1
            self.a = ((self.a >> 1) | (self.flags.cy << 7)) & 0xFF
            self.flags.cy = cy
            explanation = "RAR rotated A right through carry."
        elif group == "xchg":
            self.d, self.h = self.h, self.d
            self.e, self.l = self.l, self.e
            explanation = "XCHG swapped DE with HL."
        elif group == "sphl":
            self.sp = self.pair("HL")
            explanation = "SPHL copied HL into SP."
        elif group == "pchl":
            self.pc = self.pair("HL")
            explanation = "PCHL copied HL into PC."
        elif group == "xthl":
            lo = self.read(self.sp)
            hi = self.read((self.sp + 1) & 0xFFFF)
            self.write(self.sp, self.l)
            self.write((self.sp + 1) & 0xFFFF, self.h)
            self.l, self.h = lo, hi
            explanation = "XTHL exchanged HL with the top of the stack."
        elif group == "dad":
            hl = self.pair("HL") + self.pair(operand)
            self.flags.cy = 1 if hl > 0xFFFF else 0
            self.set_pair("HL", hl)
            explanation = f"DAD {operand} added {operand} to HL. Only CY was affected."
        elif group == "daa":
            a = self.a
            cy = self.flags.cy
            ac = self.flags.ac
            corr = 0
            if ac or (a & 0x0F) > 9:
                corr += 0x06
            if cy or a > 0x99 or (a > 0x8F and (a & 0x0F) > 9):
                corr += 0x60
                cy = 1
            self.a = self.add8(a, corr)
            self.flags.cy = cy
            explanation = "DAA decimal-adjusted A using AC and CY."
        elif group == "rim":
            pending75 = 1 if self.rst75_latch else 0
            pending65 = 1 if self.rst65_pin else 0
            pending55 = 1 if self.rst55_pin else 0
            self.a = (
                ((self.sid & 1) << 7)
                | ((1 if self.ie else 0) << 3)
                | (pending75 << 6)
                | (pending65 << 5)
                | (pending55 << 4)
                | (self.interrupt_masks & 7)
            )
            explanation = "RIM loaded interrupt masks, pending bits, IE, and SID into A."
        elif group == "sim":
            if self.a & 0x10:
                self.rst75_latch = False
            if self.a & 0x08:
                self.interrupt_masks = self.a & 0x07
            if self.a & 0x40:
                self.sod = (self.a >> 7) & 1
            explanation = "SIM updated interrupt masks and optionally reset RST 7.5."
        else:
            raise CpuError(f"Unimplemented group {group} for opcode {opcode:02X}H")

        t = spec["tstates"]
        if taken and "tstates_taken" in spec:
            t = spec["tstates_taken"]
        self.tstates += t
        self.instructions += 1
        self.last_instruction = {
            "opcode": opcode,
            "opcode_hex": f"{opcode:02X}",
            "mnemonic": spec["mnemonic"],
            "address": opcode_addr,
            "size": spec["size"],
            "tstates": t,
        }
        self.last_explanation = explanation
        return self._finish_step(before_regs, before_flags)

    def _finish_step(self, before_regs: dict, before_flags: dict) -> dict:
        after_regs = self.snapshot_regs()
        after_flags = self.snapshot_flags()
        self.changed_regs = {k for k in after_regs if after_regs[k] != before_regs[k]}
        self.changed_flags = {k for k in after_flags if after_flags[k] != before_flags[k]}
        return self.state_dict()

    def run(self, max_instructions: int = 1_000_000) -> dict:
        while not self.halted:
            if self.instructions >= max_instructions:
                raise CpuError("Execution limit reached; possible infinite loop")
            self.step()
        return self.state_dict()

    def state_dict(self) -> dict:
        return {
            "registers": {
                "A": self.a,
                "B": self.b,
                "C": self.c,
                "D": self.d,
                "E": self.e,
                "H": self.h,
                "L": self.l,
                "PC": self.pc,
                "SP": self.sp,
                "PSW": self.flags.pack(),
                "BC": self.pair("BC"),
                "DE": self.pair("DE"),
                "HL": self.pair("HL"),
                "APSW": ((self.a & 0xFF) << 8) | self.flags.pack(),
            },
            "flags": self.snapshot_flags(),
            "halted": self.halted,
            "ie": self.ie,
            "masks": self.interrupt_masks,
            "pending": {
                "TRAP": self.trap_pin,
                "RST7.5": self.rst75_latch,
                "RST6.5": self.rst65_pin,
                "RST5.5": self.rst55_pin,
            },
            "ports_out": dict(self.ports_out),
            "ports_in": dict(self.ports_in),
            "led": self.ports_out.get(0x03, 0),
            "instructions": self.instructions,
            "tstates": self.tstates,
            "mem_reads": self.mem_reads,
            "mem_writes": self.mem_writes,
            "io_ops": self.io_ops,
            "last_instruction": self.last_instruction,
            "last_explanation": self.last_explanation,
            "last_write": self.last_write,
            "last_io": self.last_io,
            "changed_regs": sorted(self.changed_regs),
            "changed_flags": sorted(self.changed_flags),
            "memory_changed": sorted(self.memory_changed),
        }
