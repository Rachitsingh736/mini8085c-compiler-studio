        ORG 0000H
        MVI A,05H
LOOP:   DCR A
        JNZ LOOP
        HLT
        END
