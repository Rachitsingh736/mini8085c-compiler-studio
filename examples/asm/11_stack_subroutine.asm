        ORG 0000H
        LXI SP,0FFFFH
        MVI A,10H
        CALL ADD5
        STA 2050H
        HLT
ADD5:   ADI 05H
        RET
        END
