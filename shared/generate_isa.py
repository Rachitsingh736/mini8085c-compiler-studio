#!/usr/bin/env python3
"""Generate canonical 8085 ISA specification used by assembler and simulators."""

from __future__ import annotations

import json
from pathlib import Path

REGS8 = ["B", "C", "D", "E", "H", "L", "M", "A"]
PAIRS = [("B", "BC"), ("D", "DE"), ("H", "HL"), ("SP", "SP")]
PAIR_PUSH = [("B", "BC"), ("D", "DE"), ("H", "HL"), ("PSW", "PSW")]


def inst(
    mnemonic: str,
    opcode: int,
    size: int,
    tstates: int,
    group: str,
    *,
    tstates_taken: int | None = None,
    operand: str | None = None,
    flags: str = "none",
    description: str = "",
    assembler_form: str | None = None,
) -> dict:
    item = {
        "mnemonic": mnemonic,
        "opcode": opcode,
        "opcode_hex": f"{opcode:02X}",
        "size": size,
        "tstates": tstates,
        "group": group,
        "flags": flags,
        "description": description,
        "assembler_form": assembler_form or mnemonic,
    }
    if tstates_taken is not None:
        item["tstates_taken"] = tstates_taken
    if operand is not None:
        item["operand"] = operand
    return item


def build() -> list[dict]:
    isa: list[dict] = []

    isa.append(inst("NOP", 0x00, 1, 4, "nop", description="No operation."))
    isa.append(inst("HLT", 0x76, 1, 5, "hlt", description="Halt the processor."))
    isa.append(inst("EI", 0xFB, 1, 4, "ei", description="Enable interrupts after the next instruction."))
    isa.append(inst("DI", 0xF3, 1, 4, "di", description="Disable maskable interrupts."))
    isa.append(inst("RIM", 0x20, 1, 4, "rim", description="Read interrupt mask into A."))
    isa.append(inst("SIM", 0x30, 1, 4, "sim", description="Set interrupt mask from A."))
    isa.append(inst("CMA", 0x2F, 1, 4, "cma", description="Complement accumulator."))
    isa.append(inst("CMC", 0x3F, 1, 4, "cmc", flags="CY", description="Complement carry."))
    isa.append(inst("STC", 0x37, 1, 4, "stc", flags="CY", description="Set carry."))
    isa.append(inst("DAA", 0x27, 1, 4, "daa", flags="SZACP", description="Decimal adjust accumulator."))
    isa.append(inst("RLC", 0x07, 1, 4, "rlc", flags="CY", description="Rotate A left, CY receives bit 7."))
    isa.append(inst("RRC", 0x0F, 1, 4, "rrc", flags="CY", description="Rotate A right, CY receives bit 0."))
    isa.append(inst("RAL", 0x17, 1, 4, "ral", flags="CY", description="Rotate A left through carry."))
    isa.append(inst("RAR", 0x1F, 1, 4, "rar", flags="CY", description="Rotate A right through carry."))
    isa.append(inst("XCHG", 0xEB, 1, 4, "xchg", description="Exchange DE and HL."))
    isa.append(inst("XTHL", 0xE3, 1, 16, "xthl", description="Exchange HL with top of stack."))
    isa.append(inst("SPHL", 0xF9, 1, 6, "sphl", description="Copy HL into SP."))
    isa.append(inst("PCHL", 0xE9, 1, 6, "pchl", description="Copy HL into PC."))

    for i, r in enumerate(REGS8):
        if r == "M":
            isa.append(inst("INR M", 0x34, 1, 10, "inr_m", flags="SZAP", operand="M"))
            isa.append(inst("DCR M", 0x35, 1, 10, "dcr_m", flags="SZAP", operand="M"))
            isa.append(inst("MVI M", 0x36, 2, 10, "mvi_m", operand="imm8", assembler_form="MVI M,n"))
        else:
            isa.append(inst(f"INR {r}", 0x04 + i * 8, 1, 4, "inr_r", flags="SZAP", operand=r))
            isa.append(inst(f"DCR {r}", 0x05 + i * 8, 1, 4, "dcr_r", flags="SZAP", operand=r))
            isa.append(inst(f"MVI {r}", 0x06 + i * 8, 2, 7, "mvi_r", operand=r, assembler_form=f"MVI {r},n"))

    for opcode in range(0x40, 0x80):
        if opcode == 0x76:
            continue
        dst = REGS8[(opcode >> 3) & 7]
        src = REGS8[opcode & 7]
        if dst == "M":
            group, t, form = "mov_mr", 7, f"MOV M,{src}"
        elif src == "M":
            group, t, form = "mov_rm", 7, f"MOV {dst},M"
        else:
            group, t, form = "mov_rr", 4, f"MOV {dst},{src}"
        isa.append(inst(form, opcode, 1, t, group, operand=f"{dst},{src}"))

    for i, (code, name) in enumerate(PAIRS):
        isa.append(inst(f"LXI {code}", 0x01 + i * 16, 3, 10, "lxi", operand=name, assembler_form=f"LXI {code},nn"))
        isa.append(inst(f"INX {code}", 0x03 + i * 16, 1, 6, "inx", operand=name))
        isa.append(inst(f"DCX {code}", 0x0B + i * 16, 1, 6, "dcx", operand=name))
        isa.append(inst(f"DAD {code}", 0x09 + i * 16, 1, 10, "dad", flags="CY", operand=name))

    isa.append(inst("LDAX B", 0x0A, 1, 7, "ldax", operand="BC"))
    isa.append(inst("LDAX D", 0x1A, 1, 7, "ldax", operand="DE"))
    isa.append(inst("STAX B", 0x02, 1, 7, "stax", operand="BC"))
    isa.append(inst("STAX D", 0x12, 1, 7, "stax", operand="DE"))
    isa.append(inst("LDA", 0x3A, 3, 13, "lda", operand="addr16", assembler_form="LDA addr"))
    isa.append(inst("STA", 0x32, 3, 13, "sta", operand="addr16", assembler_form="STA addr"))
    isa.append(inst("LHLD", 0x2A, 3, 16, "lhld", operand="addr16", assembler_form="LHLD addr"))
    isa.append(inst("SHLD", 0x22, 3, 16, "shld", operand="addr16", assembler_form="SHLD addr"))

    alu = [
        ("ADD", 0x80, "add_r", "add_m", "ADI", 0xC6, "adi", "SZACP", 4, 7),
        ("ADC", 0x88, "adc_r", "adc_m", "ACI", 0xCE, "aci", "SZACP", 4, 7),
        ("SUB", 0x90, "sub_r", "sub_m", "SUI", 0xD6, "sui", "SZACP", 4, 7),
        ("SBB", 0x98, "sbb_r", "sbb_m", "SBI", 0xDE, "sbi", "SZACP", 4, 7),
        ("ANA", 0xA0, "ana_r", "ana_m", "ANI", 0xE6, "ani", "SZACP", 4, 7),
        ("XRA", 0xA8, "xra_r", "xra_m", "XRI", 0xEE, "xri", "SZACP", 4, 7),
        ("ORA", 0xB0, "ora_r", "ora_m", "ORI", 0xF6, "ori", "SZACP", 4, 7),
        ("CMP", 0xB8, "cmp_r", "cmp_m", "CPI", 0xFE, "cpi", "SZACP", 4, 7),
    ]
    for mnem, base, g_r, g_m, imm, imm_op, g_i, flags, t_r, t_i in alu:
        for i, r in enumerate(REGS8):
            if r == "M":
                isa.append(inst(f"{mnem} M", base + i, 1, 7, g_m, flags=flags, operand="M"))
            else:
                isa.append(inst(f"{mnem} {r}", base + i, 1, t_r, g_r, flags=flags, operand=r))
        isa.append(inst(imm, imm_op, 2, t_i, g_i, flags=flags, operand="imm8", assembler_form=f"{imm} n"))

    isa.append(inst("JMP", 0xC3, 3, 10, "jmp", assembler_form="JMP addr"))
    isa.append(inst("JNZ", 0xC2, 3, 10, "jmp_cc", operand="NZ", assembler_form="JNZ addr"))
    isa.append(inst("JZ", 0xCA, 3, 10, "jmp_cc", operand="Z", assembler_form="JZ addr"))
    isa.append(inst("JNC", 0xD2, 3, 10, "jmp_cc", operand="NC", assembler_form="JNC addr"))
    isa.append(inst("JC", 0xDA, 3, 10, "jmp_cc", operand="C", assembler_form="JC addr"))
    isa.append(inst("JPO", 0xE2, 3, 10, "jmp_cc", operand="PO", assembler_form="JPO addr"))
    isa.append(inst("JPE", 0xEA, 3, 10, "jmp_cc", operand="PE", assembler_form="JPE addr"))
    isa.append(inst("JP", 0xF2, 3, 10, "jmp_cc", operand="P", assembler_form="JP addr"))
    isa.append(inst("JM", 0xFA, 3, 10, "jmp_cc", operand="M", assembler_form="JM addr"))

    isa.append(inst("CALL", 0xCD, 3, 18, "call", assembler_form="CALL addr"))
    isa.append(inst("CNZ", 0xC4, 3, 9, "call_cc", tstates_taken=18, operand="NZ", assembler_form="CNZ addr"))
    isa.append(inst("CZ", 0xCC, 3, 9, "call_cc", tstates_taken=18, operand="Z", assembler_form="CZ addr"))
    isa.append(inst("CNC", 0xD4, 3, 9, "call_cc", tstates_taken=18, operand="NC", assembler_form="CNC addr"))
    isa.append(inst("CC", 0xDC, 3, 9, "call_cc", tstates_taken=18, operand="C", assembler_form="CC addr"))
    isa.append(inst("CPO", 0xE4, 3, 9, "call_cc", tstates_taken=18, operand="PO", assembler_form="CPO addr"))
    isa.append(inst("CPE", 0xEC, 3, 9, "call_cc", tstates_taken=18, operand="PE", assembler_form="CPE addr"))
    isa.append(inst("CP", 0xF4, 3, 9, "call_cc", tstates_taken=18, operand="P", assembler_form="CP addr"))
    isa.append(inst("CM", 0xFC, 3, 9, "call_cc", tstates_taken=18, operand="M", assembler_form="CM addr"))

    isa.append(inst("RET", 0xC9, 1, 10, "ret"))
    isa.append(inst("RNZ", 0xC0, 1, 6, "ret_cc", tstates_taken=12, operand="NZ"))
    isa.append(inst("RZ", 0xC8, 1, 6, "ret_cc", tstates_taken=12, operand="Z"))
    isa.append(inst("RNC", 0xD0, 1, 6, "ret_cc", tstates_taken=12, operand="NC"))
    isa.append(inst("RC", 0xD8, 1, 6, "ret_cc", tstates_taken=12, operand="C"))
    isa.append(inst("RPO", 0xE0, 1, 6, "ret_cc", tstates_taken=12, operand="PO"))
    isa.append(inst("RPE", 0xE8, 1, 6, "ret_cc", tstates_taken=12, operand="PE"))
    isa.append(inst("RP", 0xF0, 1, 6, "ret_cc", tstates_taken=12, operand="P"))
    isa.append(inst("RM", 0xF8, 1, 6, "ret_cc", tstates_taken=12, operand="M"))

    for i, (code, name) in enumerate(PAIR_PUSH):
        isa.append(inst(f"PUSH {code}", 0xC5 + i * 16, 1, 12, "push", operand=name))
        isa.append(inst(f"POP {code}", 0xC1 + i * 16, 1, 10, "pop", operand=name))

    for n in range(8):
        isa.append(inst(f"RST {n}", 0xC7 + n * 8, 1, 12, "rst", operand=str(n)))

    isa.append(inst("IN", 0xDB, 2, 10, "in", operand="port", assembler_form="IN port"))
    isa.append(inst("OUT", 0xD3, 2, 10, "out", operand="port", assembler_form="OUT port"))

    # Directives are not opcodes; listed for documentation completeness.
    return isa


def main() -> None:
    isa = build()
    opcodes = {}
    for item in isa:
        key = item["opcode"]
        if key in opcodes:
            raise SystemExit(f"duplicate opcode {key:02X}")
        opcodes[key] = item
    spec = {
        "name": "Intel 8085 supported instruction set — Mini8085C Compiler Studio",
        "note": "Official documented 8085 instructions only. Undocumented opcodes are rejected.",
        "psw_layout": "S Z 0 AC 0 P 1 CY",
        "flags": {
            "S": "Sign: set when bit 7 of the result is 1.",
            "Z": "Zero: set when the result is 0x00.",
            "AC": "Auxiliary carry: carry/borrow between bits 3 and 4.",
            "P": "Parity: set when the result has even parity.",
            "CY": "Carry: unsigned carry or borrow, according to the instruction.",
        },
        "unsupported_policy": "Unsupported opcodes raise an execution error; they do not act as NOP.",
        "instructions": isa,
    }
    out = Path(__file__).with_name("isa-spec.json")
    out.write_text(json.dumps(spec, indent=2) + "\n")
    print(f"wrote {out} with {len(isa)} instructions")


if __name__ == "__main__":
    main()
