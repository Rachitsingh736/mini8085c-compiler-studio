# Advanced lab notes

Register, flag, PC, SP, and data-memory edits go through the TypeScript Web Worker. They are available when the CPU controls permit editing.

The architecture workspace has Exterior, Internal, Exploded, Data Flow, Pins and 2D modes. It uses CPU snapshots and instruction explanations to illustrate selected operations. The 40-pin package is an educational model, not a transistor-level die or pin-accurate waveform. Visual event descriptions may need further verification in edge cases.

Instruction builder previews opcodes via `/api/assemble`.

Hardware lab: LED = OUT 03H, switches = IN 01H, seven-segment = OUT 04H (virtual).

Step Over: if the opcode group is CALL, run until PC equals the following instruction; otherwise it is a normal Step.

Step Back restores a bounded snapshot (32 steps). External interrupt and visualization history is not fully serialized.
