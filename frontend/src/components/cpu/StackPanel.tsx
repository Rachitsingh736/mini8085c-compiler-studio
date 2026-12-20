import { useEffect } from "react";
import { useStudio } from "../../hooks/useStudio";
import { hexAddr } from "../layout/format";

export function StackPanel() {
  const { cpu, requestMemory, memorySlice } = useStudio();
  const sp = cpu?.sp ?? 0xffff;
  useEffect(() => {
    requestMemory(sp, 16);
  }, [sp, cpu?.instructions, requestMemory]);
  const bytes = memorySlice?.start === sp ? memorySlice.bytes : [];
  return (
    <div className="p-3 text-sm">
      <h3 className="font-semibold text-app-accent">Stack</h3>
      <p className="text-xs text-app-muted">8085 stack grows toward lower addresses. SP is {hexAddr(sp)}. Values are the real RAM cells at SP.</p>
      <table className="mt-2 w-full font-mono text-xs">
        <tbody>
          {bytes.slice(0, 12).map((b, i) => (
            <tr key={i} className="border-t border-app-border">
              <td>{hexAddr((sp + i) & 0xffff)}</td>
              <td>{b.toString(16).toUpperCase().padStart(2, "0")}</td>
              <td className="text-app-muted">{i === 0 ? "← SP" : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
