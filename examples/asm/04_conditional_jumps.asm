        ORG 0000H
        MVI A,00H
        MVI B,00H
        CMP B
        JZ ISZERO
        MVI C,01H
        JMP DONE
ISZERO: MVI C,0FFH
DONE:   HLT
        END
