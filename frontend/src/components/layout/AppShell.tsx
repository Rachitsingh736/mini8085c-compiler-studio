import { useEffect, useRef, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Binary,
  BookOpen,
  Boxes,
  Cpu,
  FlaskConical,
  Gauge,
  GraduationCap,
  HelpCircle,
  Info,
  Layers,
  MemoryStick,
  Palette,
  PenLine,
  Workflow,
} from "lucide-react";

const PRIMARY = [
  { to: "/", label: "Studio", icon: PenLine, end: true },
  { to: "/playground", label: "Playground", icon: Binary, end: false },
  { to: "/architecture", label: "CPU", icon: Cpu, end: false },
  { to: "/isa", label: "ISA", icon: BookOpen, end: false },
  { to: "/alu", label: "ALU", icon: FlaskConical, end: false },
  { to: "/memory", label: "Memory", icon: MemoryStick, end: false },
  { to: "/hardware", label: "Hardware", icon: Boxes, end: false },
  { to: "/compare", label: "Analysis", icon: Gauge, end: false },
  { to: "/learn", label: "Learn", icon: GraduationCap, end: false },
] as const;

const SECONDARY = [
  { to: "/examples", label: "Examples", icon: Layers },
  { to: "/pipeline", label: "Pipeline", icon: Workflow },
  { to: "/tests", label: "Tests", icon: FlaskConical },
  { to: "/docs", label: "Help", icon: HelpCircle },
  { to: "/themes", label: "Themes", icon: Palette },
  { to: "/about", label: "About", icon: Info },
] as const;

function RailLink({ to, label, icon: Icon, end }: { to: string; label: string; icon: typeof Cpu; end?: boolean }) {
  const { pathname } = useLocation();
  const ref = useRef<HTMLAnchorElement>(null);
  const active = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return (
    <NavLink
      ref={ref}
      to={to}
      end={end}
      title={label}
      className={({ isActive }) => `rail-link ${isActive ? "is-active" : ""}`}
    >
      <Icon size={16} strokeWidth={1.75} />
      <span>{label}</span>
    </NavLink>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-frame">
      <nav className="nav-rail" aria-label="Workspaces">
        <div className="rail-mark" title="Mini8085C">85</div>
        {PRIMARY.map((item) => (
          <RailLink key={item.to} {...item} />
        ))}
        <div className="rail-rule" />
        {SECONDARY.map((item) => (
          <RailLink key={item.to} {...item} />
        ))}
      </nav>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
