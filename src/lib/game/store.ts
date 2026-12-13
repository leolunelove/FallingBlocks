import { create } from "zustand";
import { EMPTY_RECORDS, loadHistory, loadRecords, type sprintSplit } from "./records";
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from "./settings";
import type { GameMode, Overlay, Phase, PieceId, Records, RunRecord, Settings } from "./types";

export type SettingsTab = "general" | "controls" | "video" | "audio" | "game";

export type HudState = {
  lastRun: RunRecord | null;
  rankedRunId: string | null;
  rankedState: "pending" | "ready" | "offline";
  submittedRunId: string | null;
  submissionStatus: "idle" | "sending" | "done" | "error";
  submissionMessage: string;
  postedResult: { nickname: string; rank: number | null; improved: boolean } | null;
  previousBest: number | null;
  holdingRestart: boolean;
  phase: Phase;
  mode: GameMode;
  completed: boolean;
  clearSerial: number;
  overlay: Overlay;
  score: number;
  lines: number;
  level: number;
  timeMs: number;
  hold: PieceId | null;
  holdLocked: boolean;
  next: PieceId[];
  combo: number;
  b2b: boolean;
  clearFeedback: { label: string; gain: number } | null;
  split: ReturnType<typeof sprintSplit>;
  levelToast: number | null;
  newBest: boolean;
  records: Records;
  history: RunRecord[];
  pieces: number;
  bestCrossMs: number | null;
  deathReason: string | null;
  settings: Settings;
  rebinding: keyof Settings["bindings"] | null;
  settingsTab: SettingsTab;
};

type Actions = {
  patch: (p: Partial<HudState>) => void;
  selectMode: (mode: GameMode) => void;
  setSettings: (s: Settings, persist?: boolean) => void;
  setOverlay: (o: Overlay) => void;
};

const MODE_KEY = "fallingblocks-mode";
function loadMode(): GameMode {
  try { return localStorage.getItem(MODE_KEY) === "sprint" ? "sprint" : "endless"; }
  catch { return "endless"; }
}

const bootMode = loadMode();
const bootSettings = typeof window === "undefined" ? DEFAULT_SETTINGS : loadSettings();
const bootRecords = typeof window === "undefined" ? EMPTY_RECORDS : loadRecords(bootMode);
const bootHistory = typeof window === "undefined" ? [] : loadHistory();

export const useTris = create<HudState & Actions>((set, get) => ({
  lastRun: null,
  rankedRunId: null,
  rankedState: "offline",
  submittedRunId: null,
  submissionStatus: "idle",
  submissionMessage: "",
  postedResult: null,
  previousBest: null,
  holdingRestart: false,
  phase: "ready",
  mode: bootMode,
  completed: false,
  clearSerial: 0,
  overlay: null,
  score: 0,
  lines: 0,
  level: 1,
  timeMs: 0,
  hold: null,
  holdLocked: false,
  next: [],
  combo: -1,
  b2b: false,
  clearFeedback: null,
  split: null,
  levelToast: null,
  newBest: false,
  records: bootRecords,
  history: bootHistory,
  pieces: 0,
  bestCrossMs: null,
  deathReason: null,
  settings: bootSettings,
  rebinding: null,
  settingsTab: "general",
  patch: (p) => set(p),
  selectMode: (mode) => {
    try { localStorage.setItem(MODE_KEY, mode); } catch { /* session only */ }
    set({ mode, records: loadRecords(mode) });
  },
  setSettings: (s, persist = true) => {
    set({ settings: s });
    if (persist) saveSettings(s);
  },
  setOverlay: (o) =>
    set({
      overlay: o,
      rebinding: get().rebinding && o !== "settings" ? null : get().rebinding,
    }),
}));

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatScore(n: number): string {
  if (n < 1_000_000) return String(Math.max(0, n | 0)).padStart(6, "0");
  return n.toLocaleString("en-US");
}

export function clearLabel(kind: string, b2b: boolean, combo: number): string {
  const names: Record<string, string> = {
    single: "SINGLE",
    double: "DOUBLE",
    triple: "TRIPLE",
    tetris: "QUAD",
    "tspin-mini": "",
    "tspin-mini-single": "SPIN",
    "tspin-single": "SPIN",
    "tspin-double": "SPIN",
    "tspin-triple": "SPIN",
  };
  const base = names[kind] ?? "";
  if (!base && combo < 1 && !b2b) return "";
  const bits = [];
  if (b2b && base) bits.push("B2B");
  if (base) bits.push(base);
  if (combo >= 1) bits.push(`${combo + 1} COMBO`);
  return bits.join("  ");
}

export function formatSprintTime(ms: number): string {
  return `${formatTime(ms)}.${String(Math.floor(ms % 1000 / 10)).padStart(2, "0")}`;
}
