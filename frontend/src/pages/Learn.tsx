import { Link } from "react-router-dom";

export function Learn() {
  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <article className="mx-auto max-w-3xl flex-1 overflow-auto p-8 leading-relaxed text-app-muted">
        <h1 className="text-2xl font-semibold text-app-accent">8085 Learning Center</h1>
        <h2 className="mt-6 text-lg text-app-text">Architecture</h2>
        <p>
          The 8085 is an 8-bit microprocessor with a 16-bit address bus. Mini8085C maps variables into RAM at 2050H and emits real opcodes that this studio executes. Open the{" "}
          <Link className="text-app-accent" to="/architecture">interactive block diagram</Link> and the{" "}
          <Link className="text-app-accent" to="/isa">instruction table</Link>.
        </p>
        <h2 className="mt-6 text-lg text-app-text">Register pairs</h2>
        <p>A is the accumulator. BC, DE, and HL are 16-bit pairs. HL is the usual memory pointer. SP grows downward from FFFFH. PC fetches the next opcode.</p>
        <h2 className="mt-6 text-lg text-app-text">Flags</h2>
        <p>S, Z, AC, P, and CY follow Intel 8085 arithmetic and logic. CMP subtracts without writing A. DCR/INR leave CY unchanged. ANA clears CY and sets AC. Parity is even.</p>
        <h2 className="mt-6 text-lg text-app-text">Machine-code encoding</h2>
        <p>
          <code>MVI A,05H</code> is <code>3E 05</code>. <code>STA 2050H</code> is <code>32 50 20</code> (little-endian address).
          <code>OUT 03H</code> is <code>D3 03</code>.
        </p>
        <h2 className="mt-6 text-lg text-app-text">Compilation vs assembly</h2>
        <p>The compiler translates Mini8085C into 8085 assembly. The assembler encodes that text into bytes. The simulator fetches those bytes; it is not a complete chip emulator.</p>
        <h2 className="mt-6 text-lg text-app-text">Stack and interrupts</h2>
        <p>CALL/PUSH write the stack. Interrupts push PC and jump to a vector. TRAP is non-maskable. RST 7.5 is edge-latched. Use SIM/RIM for masks. Demo programs must place handlers at the vector addresses.</p>
      </article>
    </div>
  );
}
