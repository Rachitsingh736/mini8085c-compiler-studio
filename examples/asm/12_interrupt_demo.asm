; Enable interrupts, unmask RST 7.5, then halt until the debugger raises RST 7.5.
        ORG 0000H
        LXI SP,0FFFFH
        JMP START
        ORG 003CH
        JMP SERVICE
        ORG 0010H
START:  MVI A,0BH
        SIM
        EI
        MVI A,00H
WAIT:   NOP
        JMP WAIT
SERVICE:MVI A,0AAH
        OUT 03H
        EI
        RET
        END
