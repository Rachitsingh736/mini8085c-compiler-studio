from app.api.routes import to_intel_hex
from app.assembler.assembler import Assembler


def test_add_sample_intel_hex():
    result = Assembler().assemble("MVI A,05H\nMVI B,03H\nADD B\nHLT")
    assert result.bytes == [0x3E, 0x05, 0x06, 0x03, 0x80, 0x76]
    assert to_intel_hex(result.image) == ":060000003E0506038076B8\n:00000001FF\n"


def test_intel_hex_checksum():
    result = Assembler().assemble("MVI A,05H\nSTA 2050H\nHLT")
    recs = to_intel_hex(result.image).strip().splitlines()
    assert recs[-1] == ":00000001FF"
    data = recs[0]
    assert data.startswith(":")
    raw = bytes.fromhex(data[1:])
    assert sum(raw) & 0xFF == 0
