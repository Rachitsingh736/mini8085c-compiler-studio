# Scope and limitations

- This is a supported-instruction educational software simulator, not a physical 8085, analog electrical model, or complete pin-accurate hardware emulator. Undocumented opcodes are not simulated. The 246 entries in the ISA metadata are not an exhaustive behavioral proof.
- Mini8085C has unsigned 8-bit values (arithmetic wraps modulo 256), up to eight user variables, no functions or arrays, and no high-level IN/OUT. Use the assembly playground for I/O and subroutines. Multiplication is compiled as repeated addition.
- The CPU labs are virtual: LED port 03H, switches port 01H, seven-segment port 04H. The 3D architecture is an instructional model, not a silicon die or cycle-accurate bus trace.
- Step Back has a bounded history; complete interrupt and visualization replay is not guaranteed. Interrupt control is educational and requires a program with suitable vectors.
- Estimates based on T-states and the configured clock are not physical timing measurements. Static listing counts and instruction categories have not been fully audited against all directives and opcodes. Compare results demonstrate the selected programs and inputs, not automatic optimization.
- Automated checks cover the tested examples and instructions. Cross-document editor revision gating, unusual assembler directives/address boundaries, worker timing, visualization labels and long-running demos still merit regression testing. The release does not claim those edge cases are fixed.
- A local FastAPI service is required; this is not ready for untrusted public API hosting without resource limits, access policy and security hardening. Some UI assets may load from external CDNs; WebGL availability varies by browser.
- No exhaustive browser matrix, accessibility audit, or external SIM8085 validation campaign is claimed.
