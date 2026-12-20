from app.assembler.assembler import Assembler
from app.assembler.encoder import parse_number


def asm(src: str):
    return Assembler().assemble(src)


def test_required_machine_code_mvi_sta_hlt():
    result = asm("""
        MVI A, 05H
        STA 2050H
        HLT
    """)
    assert result.success, result.diagnostics
    assert result.bytes == [0x3E, 0x05, 0x32, 0x50, 0x20, 0x76]


def test_led_machine_code():
    result = asm("MVI A, 55H\nOUT 03H\nHLT")
    assert result.bytes == [0x3E, 0x55, 0xD3, 0x03, 0x76]


def test_little_endian_address():
    result = asm("JMP 1234H\nHLT")
    assert result.bytes[:3] == [0xC3, 0x34, 0x12]


def test_labels_two_pass():
    result = asm("""
        JMP START
        MVI A,01H
START:  HLT
    """)
    assert result.success
    assert result.bytes[0] == 0xC3
    assert result.bytes[1] == 0x05
    assert result.bytes[2] == 0x00


def test_org_and_duplicate_label():
    result = asm("ORG 0100H\nHERE: NOP\nHERE: HLT")
    assert not result.success
    assert any("Duplicate" in d["message"] for d in result.diagnostics)


def test_undefined_label():
    result = asm("JMP MISSING\nHLT")
    assert not result.success


def test_invalid_immediate():
    result = asm("MVI A, 300\nHLT")
    assert not result.success


def test_parse_numbers():
    assert parse_number("05H") == 5
    assert parse_number("2050H") == 0x2050
    assert parse_number("0x3C") == 0x3C
    assert parse_number("00001011B") == 0x0B
