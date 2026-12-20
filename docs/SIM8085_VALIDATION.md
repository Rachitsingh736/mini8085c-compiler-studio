# External SIM8085 validation procedure

Do not invent results. Record what you observe.

1. Open https://www.sim8085.com (or another trusted 8085 simulator).
2. Assemble:

```
MVI A, 05H
STA 2050H
HLT
```

3. Confirm machine code `3E 05 32 50 20 76`.
4. Run and confirm memory `2050H = 05H`.
5. Assemble:

```
MVI A, 55H
OUT 03H
HLT
```

6. Confirm `3E 55 D3 03 76` and LED bits `01010101`.
7. Repeat a Mini8085C-generated listing (copy from this studio) and compare memory at 2050H after HLT.

Record date, tool version, and any mismatch. This repository’s automated tests verify the same encodings internally.
