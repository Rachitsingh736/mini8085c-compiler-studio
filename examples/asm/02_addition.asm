; Add two immediates in A and B.
        ORG 0000H
        MVI A,25
        MVI B,07
        ADD B
        STA 2050H
        HLT
        END
