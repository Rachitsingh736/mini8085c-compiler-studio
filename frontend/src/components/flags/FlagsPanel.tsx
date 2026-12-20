import { useStudio } from "../../hooks/useStudio";

const FLAGS = [
  { k: "S", tip: "Sign — set when bit 7 of the result is 1." },
  { k: "Z", tip: "Zero — set when the result is 00H." },
  { k: "AC", tip: "Auxiliary carry — carry or borrow between bits 3 and 4." },
  { k: "P", tip: "Parity — set when the result has even parity." },
  { k: "CY", tip: "Carry — unsigned carry/borrow. JC/JNC test this bit." },
];

export function FlagsPanel() {
  const { cpu, setFlag, canEditCpu } = useStudio();
  return (
    <section className="border-t border-app-border px-3 py-3">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-app-muted">Flags</h2>
      <div className="flex flex-wrap gap-1.5">
        {FLAGS.map((f) => {
          const on = (cpu?.flags[f.k] ?? 0) === 1;
          const changed = cpu?.changedFlags.includes(f.k);
          return (
            <button
              key={f.k}
              type="button"
              title={canEditCpu ? `${f.tip} Click to toggle.` : f.tip}
              disabled={!canEditCpu}
              onClick={() => setFlag(f.k, on ? 0 : 1)}
              className={`flag-chip disabled:opacity-40 ${on ? "is-on" : ""} ${changed ? "ring-2 ring-[var(--warning)]" : ""}`}
            >
              {f.k} {on ? "1" : "0"}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[10px] leading-relaxed text-app-muted">
        Packed PSW is S Z 0 AC 0 P 1 CY. Bit 1 stays 1. Toggle only while the CPU is paused.
      </p>
    </section>
  );
}
