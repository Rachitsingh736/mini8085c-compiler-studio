import type { AssembleResult, CompileResult } from "../types/studio";

const API = "/api";
const TIMEOUT_MS = 20000;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API}${path}`, { ...init, signal: ctrl.signal });
    if (!res.ok) {
      throw new Error(`Backend request failed (${res.status} ${res.statusText}). Is the Mini8085C API running on port 8010?`);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("The Mini8085C backend timed out. Check http://127.0.0.1:8010/api/health.");
    }
    if (err instanceof TypeError) {
      throw new Error("Cannot reach the Mini8085C backend at /api. Start it with ./start.sh or make dev.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function healthCheck(): Promise<boolean> {
  try {
    const data = await request<{ ok?: boolean; name?: string }>("/health");
    return Boolean(data.ok && data.name?.includes("Mini8085C"));
  } catch {
    return false;
  }
}

export async function compileSource(source: string): Promise<CompileResult> {
  return request("/compile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source }),
  });
}

export async function assembleSource(assembly: string): Promise<AssembleResult> {
  return request("/assemble", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ assembly }),
  });
}

export async function fetchExamples() {
  return request<{
    mini: { id: string; name: string; source: string; kind: string }[];
    asm: { id: string; name: string; source: string; kind: string }[];
  }>("/examples");
}

export async function fetchIsa() {
  return request<Record<string, unknown>>("/isa");
}

export async function executeSource(source: string) {
  return request<Record<string, unknown>>("/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source }),
  });
}

export async function fetchHex(assembly: string) {
  return request<{ success: boolean; hex?: string; diagnostics?: unknown }>("/hex", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ assembly }),
  });
}

export function downloadBlob(filename: string, content: string | Uint8Array, mime: string) {
  const blob = new Blob([content as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
