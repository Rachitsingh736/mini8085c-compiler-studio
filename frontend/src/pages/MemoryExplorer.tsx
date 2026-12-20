import { MemoryPanel } from "../components/memory/MemoryPanel";
import { IoPanel } from "../components/io/IoPanel";

export function MemoryExplorer() {
  return (
    <div className="flex h-full flex-col bg-app-page text-app-text">
      <div className="grid min-h-0 flex-1 gap-4 p-4 lg:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-app-border bg-app-panel">
          <MemoryPanel />
        </div>
        <div className="overflow-hidden rounded-xl border border-app-border bg-app-panel">
          <IoPanel />
        </div>
      </div>
    </div>
  );
}
