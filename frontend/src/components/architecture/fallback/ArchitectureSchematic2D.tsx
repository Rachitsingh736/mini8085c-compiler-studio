import { Link } from "react-router-dom";
import { useStudio } from "../../../hooks/useStudio";
import { hexByte, hexWord } from "../derive";

const CELLS = ["A", "B", "C", "D", "E", "H", "L", "PC", "SP"] as const;

export function ArchitectureSchematic2D() {
  const { cpu, explanation } = useStudio();
  const changed = new Set(cpu?.changedRegs ?? []);
  const value = (id: string) => {
    if (!cpu) return "—";
    if (id === "PC") return hexWord(cpu.pc);
    if (id === "SP") return hexWord(cpu.sp);
    return hexByte(cpu.registers[id] ?? 0);
  };
  return (
    <div className="flex h-full min-h-[16rem] flex-col bg-[#f4f1ea] p-4 text-stone-900">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.16em] text-stone-500">2D schematic · same CPU state</p>
        <Link className="text-xs text-stone-700 underline" to="/architecture">Open 3D laboratory</Link>
      </div>
      <div className="mt-3 grid flex-1 grid-cols-3 gap-2">
        {CELLS.map((id) => (
          <div key={id} className={`rounded-lg border p-3 ${changed.has(id) ? "border-amber-500 bg-amber-100" : "border-stone-300 bg-white"}`}>
            <div className="text-[10px] uppercase tracking-wider text-stone-500">{id}</div>
            <div className="font-mono text-xl">{value(id)}</div>
          </div>
        ))}
        <div className="rounded-lg border border-stone-300 bg-white p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-500">ALU</div>
          <div className="font-mono text-sm">{cpu?.lastInstruction?.mnemonic ?? "idle"}</div>
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-stone-600">{explanation || "Step an instruction to update this diagram from the simulator."}</p>
    </div>
  );
}
