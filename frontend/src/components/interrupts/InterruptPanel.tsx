import { useStudio } from "../../hooks/useStudio";

const LINES = ["TRAP", "RST7.5", "RST6.5", "RST5.5"] as const;

export function InterruptPanel() {
  const { cpu, raiseInterrupt, clearInterrupt } = useStudio();
  const masks = cpu?.masks ?? 7;
  return (
    <div className="border-t border-app-border px-3 py-3 text-xs">
      <h2 className="mb-2 font-semibold uppercase tracking-wider text-app-muted">Interrupts</h2>
      <p className="mb-2 text-[10px] text-app-muted">
        TRAP is non-maskable. RST 7.5 is latched; 5.5/6.5 are level. Masks come from SIM. Raise only affects the CPU if vectors contain code.
      </p>
      <div className="mb-2">
        IE: <span className="font-mono text-app-accent">{cpu?.ie ? "enabled" : "disabled"}</span>
      </div>
      {LINES.map((name) => {
        const pending = cpu?.pending[name];
        const maskBit =
          name === "TRAP" ? false : Boolean(masks & (1 << (name === "RST5.5" ? 0 : name === "RST6.5" ? 1 : 2)));
        return (
          <div key={name} className="mb-1 flex items-center justify-between gap-2">
            <span>{name}</span>
            <span className="text-app-muted">
              {pending ? "pending" : "idle"} {name !== "TRAP" && (maskBit ? "masked" : "unmasked")}
            </span>
            <button className="rounded bg-app-elevated px-2 py-0.5" onClick={() => raiseInterrupt(name)}>
              Raise
            </button>
            <button className="rounded bg-app-elevated px-2 py-0.5" onClick={() => clearInterrupt(name)}>
              Clear
            </button>
          </div>
        );
      })}
    </div>
  );
}
