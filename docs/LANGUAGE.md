# Mini8085C language

Unsigned 8-bit integers. At most eight variables. Addresses 2050H–2057H.

```
program     := declaration* statement*
declaration := "var" ident ("," ident)* ";"
statement   := assignment | if | while | block
assignment  := ident "=" expression ";"
if          := "if" "(" expression ")" statement ["else" statement]
while       := "while" "(" expression ")" statement
block       := "{" statement* "}"
```

Operator precedence, tightest first: `*`, `+ -`, `< >`, `== !=`, `&`, `^`, `|`.

Comments: `//`, `#`, `/* */`.

Hexadecimal literals: `0x2A`, `2AH`. Decimal: `42`. Range 0–255.

Comparisons yield 1 or 0. Arithmetic wraps modulo 256.

I/O is not part of Mini8085C. Use the 8085 assembly playground for `IN`/`OUT`.
