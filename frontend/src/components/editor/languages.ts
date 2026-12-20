import type { Monaco } from "@monaco-editor/react";

export function registerLanguages(monaco: Monaco) {
  monaco.languages.register({ id: "mini8085c" });
  monaco.languages.setMonarchTokensProvider("mini8085c", {
    tokenizer: {
      root: [
        [/\/\/.*$/, "comment"],
        [/#.*$/, "comment"],
        [/\/\*/, "comment", "@comment"],
        [/\b(var|if|else|while)\b/, "keyword"],
        [/\b0x[0-9a-fA-F]+\b/, "number"],
        [/\b[0-9A-Fa-f]+[hH]\b/, "number"],
        [/\b\d+\b/, "number"],
        [/[=<>!+\-*&^|]+/, "operator"],
        [/[A-Za-z_]\w*/, "identifier"],
      ],
      comment: [
        [/\*\//, "comment", "@pop"],
        [/./, "comment"],
      ],
    },
  });
  monaco.languages.register({ id: "asm8085" });
  monaco.languages.setMonarchTokensProvider("asm8085", {
    tokenizer: {
      root: [
        [/;.*$/, "comment"],
        [/\b(ORG|END|DB|EQU)\b/, "keyword"],
        [/\b(MVI|MOV|LDA|STA|ADD|SUB|ANA|ORA|XRA|CMP|JMP|JZ|JNZ|JC|JNC|HLT|NOP|INR|DCR|LXI|INX|DCX|IN|OUT|CALL|RET|PUSH|POP|EI|DI|RIM|SIM|RST|ADI|SUI|ANI|ORI|XRI|CPI|DAD|LHLD|SHLD)\b/, "keyword"],
        [/\b(A|B|C|D|E|H|L|M|SP|PSW)\b/, "type"],
        [/\b[0-9A-Fa-f]+H\b/, "number"],
        [/[A-Za-z_]\w*:/, "type"],
        [/[A-Za-z_]\w*/, "identifier"],
      ],
    },
  });
}
