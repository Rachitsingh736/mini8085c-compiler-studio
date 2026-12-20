
const FEATURES = [
  ["Smart Code Editor", "Write and edit programs with syntax highlighting and real-time diagnostics."],
  ["Compiler & Assembler", "Convert high-level Mini8085C programs into 8085 assembly and machine code."],
  ["CPU Simulator", "Execute instructions and monitor processor operations in real time."],
  ["Register Inspector", "Explore accumulator, general-purpose registers, register pairs, stack pointer and program counter."],
  ["Flag Monitoring", "Understand Sign, Zero, Auxiliary Carry, Parity and Carry flags."],
  ["Memory Visualization", "Inspect memory locations and observe data changes during execution."],
  ["Interactive Debugger", "Run, pause, step through instructions and examine execution flow."],
  ["I/O & LED Simulation", "Visualize output through simulated hardware interfaces."],
  ["Learning Center", "Explore examples, instruction references, tutorials and practical experiments."],
];

const STACK = ["Python", "FastAPI", "React", "TypeScript", "Vite", "Monaco Editor", "Tailwind CSS"];

export function About() {
  return (
    <div className="wb-shell flex h-full flex-col text-app-text">
      <article className="min-h-0 flex-1 overflow-auto">
        <header className="mx-auto max-w-4xl px-6 pb-8 pt-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-app-accent">Microprocessor workbench</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">Mini8085C Compiler Studio</h1>
          <h2 className="mt-2 text-lg text-app-muted">Code. Compile. Execute. Explore.</h2>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-app-muted">
            Mini8085C Compiler Studio is an interactive 8085 microprocessor programming and simulation environment designed to make low-level programming simple, visual, and engaging.
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-app-muted">
            It provides a complete learning workspace where users can write programs, compile code into 8085 assembly language, explore machine instructions, and execute programs while observing the internal working of the processor.
          </p>
        </header>
        <section className="border-t border-app-border">
          <div className="mx-auto max-w-4xl px-6 py-8">
            <h2 className="text-xl font-semibold">Explore the Power of 8085</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {FEATURES.map(([title, body]) => (
                <li key={title} className="rounded-xl border border-app-border bg-app-panel px-4 py-3">
                  <div className="text-sm font-medium">{title}</div>
                  <p className="mt-1 text-sm leading-6 text-app-muted">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="border-t border-app-border">
          <div className="mx-auto max-w-4xl px-6 py-8">
            <h2 className="text-xl font-semibold">Our Objective</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-app-muted">
              To bridge the gap between theoretical microprocessor concepts and practical implementation through an interactive, easy-to-use and visually engaging programming environment.
            </p>
          </div>
        </section>
        <section className="border-t border-app-border">
          <div className="mx-auto max-w-4xl px-6 py-8">
            <h2 className="text-xl font-semibold">Project Team</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {["Rachit Kumar Singh", "Himanshu Prakash"].map((name) => (
                <li key={name} className="rounded-xl border border-app-border bg-app-elevated px-4 py-4">
                  <div className="text-[10px] uppercase tracking-[0.14em] text-app-muted">Member</div>
                  <div className="mt-1 text-base font-medium">{name}</div>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="border-t border-app-border">
          <div className="mx-auto max-w-4xl px-6 py-8 pb-12">
            <h2 className="text-xl font-semibold">Technology Stack</h2>
            <p className="mt-2 text-sm text-app-muted">Python · FastAPI · React · TypeScript · Vite · Monaco Editor · Tailwind CSS</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {STACK.map((item) => (
                <li key={item} className="rounded-full border border-app-border bg-app-panel px-3 py-1 text-xs">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </article>
    </div>
  );
}
