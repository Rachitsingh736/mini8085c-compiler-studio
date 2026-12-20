import { Navigate, Route, Routes } from "react-router-dom";
import { StudioProvider } from "./hooks/useStudio";
import { About } from "./pages/About";
import { AluLab } from "./pages/AluLab";
import { HardwareLab } from "./pages/HardwareLab";
import { Architecture } from "./pages/Architecture";
import { Compare } from "./pages/Compare";
import { Docs } from "./pages/Docs";
import { Examples } from "./pages/Examples";
import { IsaReference } from "./pages/IsaReference";
import { Learn } from "./pages/Learn";
import { MemoryExplorer } from "./pages/MemoryExplorer";
import { Pipeline } from "./pages/Pipeline";
import { TestsPage } from "./pages/Tests";
import { ThemeGallery } from "./pages/ThemeGallery";
import { Workbench } from "./pages/Workbench";
import { AppShell } from "./components/layout/AppShell";

export default function App() {
  return (
    <StudioProvider>
      <AppShell>
      <Routes>
        <Route path="/" element={<Workbench />} />
        <Route path="/playground" element={<Workbench mode="playground" />} />
        <Route path="/examples" element={<Examples />} />
        <Route path="/pipeline" element={<Pipeline />} />
        <Route path="/memory" element={<MemoryExplorer />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/architecture" element={<Architecture />} />
        <Route path="/isa" element={<IsaReference />} />
        <Route path="/compare" element={<Compare />} />
        <Route path="/alu" element={<AluLab />} />
        <Route path="/hardware" element={<HardwareLab />} />
        <Route path="/docs" element={<Docs />} />
        <Route path="/tests" element={<TestsPage />} />
        <Route path="/about" element={<About />} />
        <Route path="/themes" element={<ThemeGallery />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </AppShell>
    </StudioProvider>
  );
}
