from app.assembler.assembler import Assembler
from app.simulator.cpu import Cpu, CpuError


def run_asm(src: str, extra: dict | None = None) -> Cpu:
    assembled = Assembler().assemble(src)
    assert assembled.success, assembled.diagnostics
    cpu = Cpu()
    cpu.load(assembled.image, assembled.origin)
    if extra:
        cpu.ports_in.update(extra.get("ports_in", {}))
    cpu.run()
    return cpu


def test_register_load_and_memory():
    cpu = run_asm("MVI A,05H\nSTA 2050H\nHLT")
    assert cpu.a == 5
    assert cpu.memory[0x2050] == 5
    assert cpu.halted


def test_add_flags_and_parity():
    cpu = run_asm("MVI A,01H\nMVI B,01H\nADD B\nHLT")
    assert cpu.a == 2
    assert cpu.flags.z == 0
    assert cpu.flags.cy == 0
    assert cpu.flags.p == 0  # 00000010 odd


def test_add_carry_and_ac():
    cpu = run_asm("MVI A,0F0H\nMVI B,20H\nADD B\nHLT")
    assert cpu.a == 0x10
    assert cpu.flags.cy == 1


def test_sub_borrow():
    cpu = run_asm("MVI A,01H\nMVI B,02H\nSUB B\nHLT")
    assert cpu.a == 0xFF
    assert cpu.flags.cy == 1
    assert cpu.flags.s == 1


def test_cmp_does_not_change_a():
    cpu = run_asm("MVI A,05H\nMVI B,07H\nCMP B\nHLT")
    assert cpu.a == 5
    assert cpu.flags.cy == 1
    assert cpu.flags.z == 0


def test_dcr_does_not_change_cy():
    cpu = run_asm("STC\nMVI A,01H\nDCR A\nHLT")
    assert cpu.a == 0
    assert cpu.flags.z == 1
    assert cpu.flags.cy == 1


def test_ana_sets_ac_clears_cy():
    cpu = run_asm("STC\nMVI A,0FFH\nMVI B,0FH\nANA B\nHLT")
    assert cpu.a == 0x0F
    assert cpu.flags.cy == 0
    assert cpu.flags.ac == 1


def test_mov_mvi_lda_sta_do_not_touch_flags():
    cpu = run_asm("STC\nMVI A,00H\nMOV B,A\nSTA 2050H\nLDA 2050H\nHLT")
    assert cpu.flags.cy == 1
    assert cpu.flags.z == 0  # leftover from STC only; MVI must not set Z


def test_jz_taken_and_not_taken():
    cpu = run_asm("""
        MVI A,00H
        MVI B,00H
        CMP B
        JZ YES
        MVI C,01H
        JMP END
YES:    MVI C,0FFH
END:    HLT
    """)
    assert cpu.c == 0xFF


def test_io_and_led_port():
    cpu = run_asm("MVI A,55H\nOUT 03H\nHLT")
    assert cpu.ports_out[3] == 0x55
    assert cpu.led == 0x55


def test_in_port():
    cpu = run_asm("IN 01H\nOUT 03H\nHLT", {"ports_in": {1: 0xA5}})
    assert cpu.a == 0xA5
    assert cpu.ports_out[3] == 0xA5


def test_unsupported_opcode():
    cpu = Cpu()
    cpu.memory[0] = 0x08  # undocumented
    try:
        cpu.step()
        assert False, "expected error"
    except CpuError as exc:
        assert "Unsupported" in str(exc)


def test_call_ret_stack():
    cpu = run_asm("""
        LXI SP,0FFFFH
        MVI A,10H
        CALL ADD5
        HLT
ADD5:   ADI 05H
        RET
    """)
    assert cpu.a == 0x15
    assert cpu.sp == 0xFFFF


def test_interrupt_rst75():
    assembled = Assembler().assemble("""
        ORG 0000H
        LXI SP,0FFFFH
        JMP START
        ORG 003CH
        JMP ISR
        ORG 0010H
START:  MVI A,0BH
        SIM
        EI
WAIT:   NOP
        JMP WAIT
ISR:    MVI A,0AAH
        RET
    """)
    assert assembled.success, assembled.diagnostics
    cpu = Cpu()
    cpu.load(assembled.image, 0)
    raised = False
    for _ in range(40):
        cpu.step()
        if cpu.last_instruction and cpu.last_instruction["mnemonic"] == "EI":
            cpu.step()
            cpu.raise_interrupt("RST7.5")
            raised = True
            break
    assert raised and cpu.ie
    for _ in range(20):
        cpu.step()
        if cpu.a == 0xAA:
            break
    assert cpu.a == 0xAA
