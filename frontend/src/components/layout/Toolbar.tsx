import { Binary, Bug, ChevronDown, FileCode, FileDigit, FilePlus, FolderOpen, Gauge, Moon, Pause, Play, RotateCcw, Save, Square, StepForward, Sun, Wifi, WifiOff } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { useStudio } from "../../hooks/useStudio";

function Btn({
  title,
  onClick,
  children,
  disabled,
  kbd,
  buttonRef,
}: {
  title: string;
  onClick?: () => void;
  children: ReactNode;
  disabled?: boolean;
  kbd?: string;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={buttonRef}
      title={kbd ? `${title} (${kbd})` : title}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-app-text hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-35"
    >
      {children}
    </button>
  );
}

type MenuItem = {
  id: string;
  label: string;
  detail: string;
  icon: ReactNode;
  disabled: boolean;
  run: () => void;
};

export function Toolbar() {
  const s = useStudio();
  const location = useLocation();
  const fileRef = useRef<HTMLInputElement>(null);
  const downloadRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);
  const [box, setBox] = useState<{ top: number; left: number } | null>(null);
  const menuId = useId();

  const machineReady =
    Boolean(s.assembleResult?.success) && (s.editorMode === "playground" ? !s.playgroundStale : !s.sourceStale);
  const asmReady =
    s.editorMode === "playground"
      ? s.asmSource.trim().length > 0
      : Boolean(s.compileResult?.success && s.generatedAsm.trim() && !s.sourceStale);

  const itemsRef = useRef<MenuItem[]>([]);
  const items: MenuItem[] = [
    {
      id: "asm",
      label: "Assembly (.asm)",
      detail: s.editorMode === "playground" ? "Current playground source" : "Generated assembly for this compile",
      icon: <FileCode size={16} />,
      disabled: !asmReady,
      run: () => s.downloadAsm(),
    },
    {
      id: "bin",
      label: "Binary (.bin)",
      detail: "Raw machine bytes from the program origin",
      icon: <Binary size={16} />,
      disabled: !machineReady,
      run: () => void s.downloadBin(),
    },
    {
      id: "hex",
      label: "Intel HEX (.hex)",
      detail: "Address records for the assembled bytes",
      icon: <FileDigit size={16} />,
      disabled: !machineReady,
      run: () => void s.downloadHex(),
    },
  ];
  itemsRef.current = items;

  const place = () => {
    const trigger = downloadRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const width = 280;
    const height = 168;
    let top = rect.bottom + 6;
    if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 6);
    let left = rect.left;
    if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
    setBox({ top, left });
  };

  const close = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) downloadRef.current?.focus();
  };

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, s.cpuControlOpen]);

  useEffect(() => {
    const dismiss = () => setOpen(false);
    window.addEventListener("mini8085c-dismiss-popups", dismiss);
    return () => window.removeEventListener("mini8085c-dismiss-popups", dismiss);
  }, []);

  useEffect(() => {
    if (!open) return;
    place();
    const onPlace = () => place();
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || downloadRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        const list = itemsRef.current;
        setFocusIndex((current) => {
          let next = current;
          for (let i = 0; i < list.length; i += 1) {
            next = (next + step + list.length) % list.length;
            if (!list[next].disabled) break;
          }
          return next;
        });
      } else if (event.key === "Enter") {
        event.preventDefault();
        const item = itemsRef.current[focusIndex];
        if (item && !item.disabled) {
          item.run();
          close();
        }
      }
    };
    window.addEventListener("resize", onPlace);
    window.addEventListener("scroll", onPlace, true);
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", onPlace);
      window.removeEventListener("scroll", onPlace, true);
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, focusIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (open) return;
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key === "Enter") {
        e.preventDefault();
        void s.compile();
      } else if (meta && e.key.toLowerCase() === "s") {
        e.preventDefault();
        s.saveSource();
      } else if (meta && e.key.toLowerCase() === "o") {
        e.preventDefault();
        fileRef.current?.click();
      } else if (e.key === "F5" && !e.shiftKey) {
        e.preventDefault();
        s.run();
      } else if (e.key === "F10") {
        e.preventDefault();
        s.step();
      } else if (e.key === "F5" && e.shiftKey) {
        e.preventDefault();
        s.stop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [s, open]);

  const statusShort = s.statusMessage.startsWith("Source")
    ? "Recompile"
    : s.statusMessage.startsWith("Assembly")
      ? "Reassemble"
      : s.statusMessage;

  return (
    <header className="border-b border-app-border bg-app-elevated text-app-text">
      <div className="flex flex-wrap items-center gap-1 px-2 py-1">
        <Link to="/" className="brand-lockup shrink-0" title="Mini8085C Compiler Studio">
          <span className="brand-mark">85</span>
          <span>
            <span className="brand-name">Mini8085C</span>
            <span className="brand-sub">{s.filename}{s.dirty ? " · unsaved" : ""}</span>
          </span>
        </Link>
        <Btn title="New file" onClick={s.newFile}>
          <FilePlus size={15} /> New
        </Btn>
        <Btn title="Open file" kbd="⌘O" onClick={() => fileRef.current?.click()}>
          <FolderOpen size={15} /> Open
        </Btn>
        <input
          ref={fileRef}
          type="file"
          accept=".mini,.asm,.txt"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            s.openFile(await f.text(), f.name);
          }}
        />
        <Btn title="Save" kbd="⌘S" onClick={s.saveSource}>
          <Save size={15} /> Save
        </Btn>
        <span className="mx-1 h-5 w-px shrink-0 bg-app-border" />
        <button
          className="h-8 shrink-0 rounded-md bg-sky-500 px-3 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40"
          onClick={() => void s.compile()}
          disabled={s.compiling}
          title="Compile Mini8085C (⌘Enter)"
        >
          Compile
        </button>
        <button
          className="h-8 shrink-0 rounded-md bg-app-panel px-3 text-xs font-semibold text-app-violet disabled:opacity-40"
          onClick={() => void s.assemble()}
          disabled={s.compiling}
        >
          Assemble
        </button>
        <button className="h-8 shrink-0 rounded-md bg-app-panel px-3 text-xs font-medium disabled:opacity-40" onClick={s.loadProgram} disabled={!s.canLoad} title={s.loadTitle}>
          Load
        </button>
        <span className="mx-1 h-5 w-px shrink-0 bg-app-border" />
        <Btn title={s.runTitle} kbd="F5" onClick={s.run} disabled={!s.canRun}>
          <Play size={15} className="text-app-success" /> Run
        </Btn>
        <Btn title="Pause" onClick={s.pause} disabled={!s.canPause}>
          <Pause size={15} /> Pause
        </Btn>
        <Btn title={s.stepTitle} kbd="F10" onClick={s.step} disabled={!s.canStep}>
          <StepForward size={15} /> Step
        </Btn>
        <Btn title="Step Over (CALL runs until return address)" onClick={s.stepOver} disabled={!s.canStep}>
          Over
        </Btn>
        <Btn title="Restore previous CPU snapshot" onClick={s.stepBack} disabled={!s.canEditCpu}>
          Back
        </Btn>
        <Btn title="Stop (preserve CPU)" kbd="Shift+F5" onClick={s.stop} disabled={!s.canStop}>
          <Square size={15} /> Stop
        </Btn>
        <Btn title="Reset CPU (keeps source and theme)" onClick={s.reset} disabled={!s.canReset}>
          <RotateCcw size={15} /> Reset
        </Btn>
        <span className="mx-1 h-5 w-px shrink-0 bg-app-border" />
        <Btn title="CPU Register Control Center" onClick={() => s.setCpuControlOpen(true)} disabled={!s.canEditCpu}>
          CPU
        </Btn>
        <label className="flex shrink-0 items-center gap-1 text-[10px] uppercase text-app-muted">
          <Gauge size={14} />
          <select value={s.speed} onChange={(e) => s.setSpeed(e.target.value as typeof s.speed)} className="h-7 rounded px-1 text-app-text" title="Execution speed">
            <option value="slow">Slow</option>
            <option value="normal">Normal</option>
            <option value="fast">Fast</option>
          </select>
        </label>
        <Btn title="Downloads" buttonRef={downloadRef} onClick={() => {
          setFocusIndex(Math.max(0, items.findIndex((item) => !item.disabled)));
          setOpen((v) => !v);
        }}>
          Download <ChevronDown size={12} />
        </Btn>
        <Btn title="Execution trace" onClick={() => s.setBottomTab("trace")}>
          <Bug size={15} />
        </Btn>
        <span className="ml-auto flex shrink-0 items-center gap-1 pr-1">
          <span className={`status-pill ${s.execState === "running" ? "live" : ""}`}><i />{s.execState}</span>
          {s.statusMessage && (
            <span className="max-w-[7.5rem] truncate rounded bg-app-panel px-2 py-0.5 text-[10px] text-app-warning" title={s.statusMessage}>
              {statusShort}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-[10px] text-app-muted" title="Backend /api/health">
            {s.health === "connected" ? <Wifi size={14} className="text-app-success" /> : <WifiOff size={14} className="text-app-error" />}
            {s.health !== "connected" && (
              <button className="underline" onClick={s.retryHealth}>
                Retry
              </button>
            )}
          </span>
        </span>
        <select
          className="ml-1 h-7 shrink-0 rounded px-1 text-[10px]"
          value={s.layoutPreset}
          onChange={(e) => s.applyLayoutPreset(e.target.value)}
          title="Layout preset. Does not reset source, CPU, or theme."
        >
          <option value="coding">Coding</option>
          <option value="debug">Debug</option>
          <option value="learn">Learning</option>
          <option value="analysis">Analysis</option>
          <option value="hardware">Hardware</option>
        </select>
        <Btn title="Theme" onClick={s.toggleTheme}>
          {s.theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </Btn>
      </div>
      {open && box && createPortal(
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          className="download-menu fixed z-[80] w-[280px] rounded-[10px] border border-app-border p-1.5 text-app-text"
          style={{ top: box.top, left: box.left, background: "var(--popup-bg)", boxShadow: "var(--popup-shadow)" }}
        >
          {items.map((item, index) => (
            <button
              key={item.id}
              role="menuitem"
              disabled={item.disabled}
              className="flex min-h-10 w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-[var(--bg-hover)] focus-visible:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              style={{ outline: index === focusIndex ? "2px solid var(--focus-ring)" : undefined }}
              onMouseEnter={() => setFocusIndex(index)}
              onClick={() => {
                if (item.disabled) return;
                item.run();
                close();
              }}
            >
              <span className="text-app-accent">{item.icon}</span>
              <span>
                <span className="block text-xs font-medium">{item.label}</span>
                <span className="block text-[10px] text-app-muted">{item.detail}</span>
              </span>
            </button>
          ))}
        </div>,
        document.body,
      )}
    </header>
  );
}
