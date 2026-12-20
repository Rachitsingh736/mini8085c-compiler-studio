        ORG 0000H
        MVI A,0ABH
        STA 2050H
        LDA 2050H
        MOV B,A
        HLT
        END
