import { createPortal } from "react-dom";
import { Leaderboard, SubmitScore } from "./Leaderboard";
import { Icon } from "./Icon";
import { memo, useEffect, useRef, useState } from "react";
import type { Controller } from "@/lib/game/controller";
import { DEFAULT_SETTINGS, ACTION_LABELS, HANDLING_PRESETS, codesLabel, saveSettings } from "@/lib/game/settings";
import { formatScore, formatTime, formatSprintTime, useTris, type SettingsTab } from "@/lib/game/store";

import type { Action, Settings } from "@/lib/game/types";

import { restoreOverlayFocus } from "./overlayFocus";

function EndRunFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const overlay = useTris(s => s.overlay);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => restoreOverlayFocus(previous);
  }, []);
  const dismiss = () => {
    if (useTris.getState().overlay) useTris.getState().setOverlay(null);
  };
  return createPortal(<div className={`end-run-backdrop ${className}`} onClick={e => {
    if (e.target === e.currentTarget) dismiss();
  }}>
    <div className="end-run-card" role="dialog" aria-modal="true" aria-labelledby="end-run-title" tabIndex={-1} ref={panel} onKeyDown={e => {
      if (e.key !== "Tab") return;
      const controls = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)');
      if (!controls?.length) return;
      const first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) { e.preventDefault(); first.focus(); }
    }}>
      {overlay && <button type="button" className="dialog-close icon-button" aria-label="Close" onClick={dismiss}><Icon name="close" /></button>}
      {children}
    </div>
  </div>, document.body);
}

export const PlayOverlays = memo(function PlayOverlays({ ctrl }: { ctrl: Controller | null }) {
  const restartKeys = useTris(s => s.settings.bindings.restart);
  const phase = useTris((s) => s.phase);
  const mode = useTris((s) => s.mode);
  const completed = useTris((s) => s.completed);
  const overlay = useTris((s) => s.overlay);
  const score = useTris((s) => s.score);
  const lines = useTris((s) => s.lines);
  const level = useTris((s) => s.level);
  const timeMs = useTris((s) => s.phase === "over" || s.overlay === "results" ? s.timeMs : 0);
  const newBest = useTris((s) => s.newBest);
  const records = useTris((s) => s.records);
  const levelToast = useTris((s) => s.levelToast);
  const pieces = useTris((s) => s.pieces);
  const bestCrossMs = useTris((s) => s.bestCrossMs);
  const history = useTris((s) => s.history);
  return (
    <>
      {levelToast && phase === "playing" ? (
        <div className="float-tag float-level" aria-hidden>
          LEVEL {String(levelToast).padStart(2, "0")}
        </div>
      ) : null}

      {phase === "paused" && overlay === null ? (
        <EndRunFrame className="pause-dialog">
          <header className="end-run-header"><p className="end-run-mode">Take a moment</p><h2 id="end-run-title">Paused<span>.</span></h2></header>
          <button type="button" className="end-run-primary" onClick={() => ctrl?.resume()}>Resume <kbd aria-hidden="true">Esc</kbd></button>
          <div className="pause-options">
            <button type="button" onClick={() => ctrl?.restart()}>Restart run</button>
            <button type="button" onClick={() => useTris.getState().setOverlay("settings")}>Settings</button>
            <button type="button" onClick={() => ctrl?.quit()}>Back to menu</button>
          </div>
        </EndRunFrame>
      ) : null}

      {phase === "over" && overlay === null ? (
        <EndRunFrame>
          <header className="end-run-header">
            <p className="end-run-mode">{mode === "sprint" ? "40-line sprint" : "Endless survival"}</p>
            <h2 id="end-run-title">{completed ? "Sprint complete" : "Run over"}<span>.</span></h2>
          </header>
          <div className="end-run-hero">
            <p className="end-run-label">{completed ? "Finish time" : "Final score"}</p>
            <p className="end-run-value">{completed ? formatSprintTime(timeMs) : score.toLocaleString("en-US")}</p>
            <p className={`end-run-best${newBest ? " is-new" : ""}`}>{newBest ? mode === "sprint" ? "New fastest time" : "New personal best" : mode === "sprint" ? records.sprintBestMs ? `Personal best ${formatSprintTime(records.sprintBestMs)}` : "Clear 40 lines to finish" : `Personal best ${records.highScore.toLocaleString("en-US")}`}</p>
          </div>
          <dl className="end-run-stats">
            <div><dt>Lines</dt><dd>{mode === "sprint" ? `${Math.min(lines, 40)} / 40` : lines}</dd></div>
            <div><dt>{completed ? "Score" : mode === "sprint" ? "Lines left" : "Level"}</dt><dd>{completed ? score.toLocaleString("en-US") : mode === "sprint" ? Math.max(0, 40 - lines) : level}</dd></div>
            <div><dt>{completed ? "Pieces" : "Time"}</dt><dd>{completed ? pieces : formatTime(timeMs)}</dd></div>
          </dl>
          <button type="button" className="end-run-primary" onClick={() => ctrl?.restart()}>Play again {restartKeys.length > 0 && <kbd aria-hidden="true">{codesLabel(restartKeys)}</kbd>}</button>
          <div className="end-run-secondary">
            <button type="button" onClick={() => useTris.getState().setOverlay("results")}>Run details</button>
            <button type="button" onClick={() => ctrl?.quit()}>Change mode</button>
          </div>
          <SubmitScore />
        </EndRunFrame>
      ) : null}

      {overlay === "results" ? (
        <EndRunFrame>
          <header className="end-run-header"><p className="end-run-mode">Your last run</p><h2 id="end-run-title">Run details<span>.</span></h2></header>
          <table className="records-table">
            <thead>
              <tr>
                <th />
                <th>Run</th>
                <th>Best</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Score</th>
                <td>{formatScore(score)}</td>
                <td>{formatScore(records.highScore)}</td>
              </tr>
              <tr>
                <th>Lines</th>
                <td>{lines}</td>
                <td>{records.mostLines}</td>
              </tr>
              {mode === "endless" && <tr>
                <th>Level</th>
                <td>{String(level).padStart(2, "0")}</td>
                <td>{String(records.highestLevel).padStart(2, "0")}</td>
              </tr>}
              <tr>
                <th>Time</th>
                <td>{mode === "sprint" ? formatSprintTime(timeMs) : formatTime(timeMs)}</td>
                <td>{mode === "sprint" ? records.sprintBestMs ? formatSprintTime(records.sprintBestMs) : "—" : formatTime(records.longestMs)}</td>
              </tr>
              <tr>
                <th>Pieces</th>
                <td>{pieces}</td>
                <td>—</td>
              </tr>
              <tr>
                <th>Pace</th>
                <td>{timeMs > 0 ? `${(pieces / (timeMs / 1000)).toFixed(2)} pcs/s` : "—"}</td>
                <td>—</td>
              </tr>
              {newBest && <tr>
                <th>Record</th>
                <td colSpan={2}>{mode === "sprint" ? "New fastest time" : bestCrossMs != null ? `New best at ${formatTime(bestCrossMs)}` : "New personal best"}</td>
              </tr>}
            </tbody>
          </table>
          {history.length > 0 ? (
            <div className="history-block">
              <p className="slot-label">Recent</p>
              <ol className="history-list">
                {history.filter((r) => (r.mode ?? "endless") === mode).slice(0, 5).map((run) => (
                  <li key={run.at}>
                    <span>{formatScore(run.score)}</span>
                    <span>{mode === "sprint" ? `${Math.min(40, run.lines)}/40` : `L${String(run.level).padStart(2, "0")}`}</span>
                    <span>{mode === "sprint" ? formatSprintTime(run.timeMs) : formatTime(run.timeMs)}</span>
                    <span>{run.pps.toFixed(2)}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
          <button type="button" className="end-run-primary" onClick={() => ctrl?.restart()}>Play again {restartKeys.length > 0 && <kbd aria-hidden="true">{codesLabel(restartKeys)}</kbd>}</button>
          <div className="end-run-secondary">
            <button type="button" onClick={() => useTris.getState().setOverlay(null)}>Back to summary</button>
            <button type="button" onClick={() => ctrl?.quit()}>Change mode</button>
          </div>
        </EndRunFrame>
      ) : null}
    </>
  );
});

export const ChromeOverlays = memo(function ChromeOverlays({ ctrl }: { ctrl: Controller | null }) {
  const overlay = useTris((s) => s.overlay);
  if (overlay === "menu") return <MenuOverlay />;
  if (overlay === "leaderboard") return <Leaderboard />;
  if (overlay === "updates") return <UpdatesOverlay />;
  if (overlay === "help") return <HelpOverlay />;
  if (overlay === "settings") return <SettingsOverlay ctrl={ctrl} />;
  return null;
});

const UPDATE_LOG = [
  {
    date: "2026-12-13",
    label: "December 13, 2026",
    title: "Race your best",
    changes: [
      "Sprint puts the timer and lines left first. After each clear, see how far ahead or behind your fastest run you are. Older records use an estimated split based on average pace.",
      "Pieces and pace count only blocks you place. Run details now agree with the personal best shown at the finish.",
      "Line-clear points sit beside the board so the landing guide stays visible.",
      "Space starts a run after you close Settings, How to play, Updates or the Top 10.",
    ],
  },
  {
    date: "2026-12-13",
    label: "December 13, 2026",
    title: "A quieter opening",
    changes: [
      "A soft midnight gradient with a fine, still texture dims as you start playing.",
      "Pick a mode and press Play. Sound, settings, help and the Top 10 are one tap away.",
      "The board has clearer piece previews and a stronger landing guide.",
      "Turn your phone sideways to play with controls on either side of a taller board.",
    ],
  },
  { date: "2026-11-24", label: "November 24, 2026", title: "Straight back to play", changes: ["Resuming or replaying a run returns keyboard focus to the board, so Space drops a piece instead of reopening the menu.", "Keyboard shortcut badges stay hidden on phone and touch layouts."] },
  { date: "2026-11-23", label: "November 23, 2026", title: "Less in the way", changes: ["A quieter Play-first opening and compact menu, with a single header row on phones.", "Refreshed Pause and Help screens, with instructions suited to touch or keyboard.", "Settings now opens on Basics; existing key bindings and timing are in Advanced.", "The leaderboard marks your own row and test names have been relabelled as Player, with their scores preserved."] },
  { date: "2026-10-31", label: "October 31, 2026", title: "An easier next run", changes: ["Play again, Run details, and Change mode now sit above score posting, so replay is easier to reach in shorter windows.", "Run details give pace its own labelled row, measured in pieces per second."] },
  { date: "2026-10-29", label: "October 29, 2026", title: "A quick hello", changes: ["A brief logo and title reveal flows into the menu in under a second while the game loads underneath.", "Any tap or key skips the intro. Reduced-motion preferences skip it automatically.", "Leaderboard names now filter common offensive words and disguised spellings, with checks on the server too."] },
  { date: "2026-10-28", label: "October 28, 2026", title: "Clearer controls, quieter scores", changes: ["Touch controls now separate movement from rotation, with clearer labels and a distinct Drop button.", "Line-clear points appear beside the cleared rows instead of across the middle of the board, on desktop and mobile.", "Touch releases are handled more reliably, including interrupted presses. Desktop keyboard controls and handling stay the same."] },
  { date: "2026-10-22", label: "October 22, 2026", title: "A cleaner clear", changes: ["Completed lines now fade away smoothly in their own colours, without a white flash or extra screen shake.", "The quick line-clear timing, controls, and reduced-motion support stay the same."] },
  { date: "2026-10-19", label: "October 19, 2026", title: "A new shade of FallingBlocks", changes: ["Midnight-blue surfaces, soft lavender accents, and warm ivory text across the game and menus.", "A softer block palette with peach, lavender, sky blue, sage, and gold tones.", "Flat, clean blocks on the board and in Hold and Next, with bevels and shine removed.", "The logo, browser icon, and social sharing preview now match the new colours."] },
  { date: "2026-10-17", label: "October 17, 2026", title: "A smoother way in", changes: ["New FallingBlocks logo: a mint falling block above a landing line, now in the header, opening, and favicon.", "The opening logo drops into a gentle bounce above the line. Play starts immediately, even during the animation.", "Cleaner Fixel typography and a simpler welcome screen.", "Opening animations respect your reduced-motion preference.", "Lighter font assets and fewer redraws, with background rendering suspended when the tab is hidden."] },
  { date: "2026-10-15", label: "October 15, 2026", title: "A fresh start as FallingBlocks", changes: ["Refreshed FallingBlocks branding, modern typography, and calmer navigation.", "A cleaner results screen, with your score up front and a clear way to play again.", "Finished runs post automatically when your player name is remembered.", "Our new home: fallingblocks.vip."] },
  { date: "2026-10-08", label: "October 8, 2026", title: "More ways to chase a best", changes: ["Worldwide top 10 for Endless scores and 40-line Sprint times.", "Personal bests and recent runs saved on your device.", "Touch controls for mobile, plus clearer line-clear feedback."] },
];

function UpdatesOverlay() {
  return <EndRunFrame>
    <header className="end-run-header"><p className="end-run-mode">FallingBlocks / Changelog</p><h2 id="end-run-title">What’s new<span>?</span></h2></header>
    <ol className="update-log">{UPDATE_LOG.map(entry => <li key={entry.date + entry.title}>
      <time dateTime={entry.date}>{entry.label}</time><h3>{entry.title}</h3>
      <ul>{entry.changes.map(change => <li key={change}>{change}</li>)}</ul>
    </li>)}</ol>
    <button type="button" className="end-run-primary" onClick={() => useTris.getState().setOverlay(null)}>Done</button>
  </EndRunFrame>;
}

function MenuOverlay() {
  return <EndRunFrame className="navigation-dialog">
    <header className="end-run-header"><p className="end-run-mode">FallingBlocks</p><h2 id="end-run-title">Menu<span>.</span></h2></header>
    <div className="navigation-options">
      <button type="button" onClick={() => useTris.getState().setOverlay("leaderboard")}>Top 10 <Icon name="trophy" /></button>
      <button type="button" onClick={() => useTris.getState().setOverlay("help")}>How to play <span aria-hidden="true">↗</span></button>
      <button type="button" onClick={() => useTris.getState().setOverlay("settings")}>Settings <span aria-hidden="true">↗</span></button>
      <button type="button" onClick={() => useTris.getState().setOverlay("updates")}>Updates <span aria-hidden="true">↗</span></button>
    </div>
  </EndRunFrame>;
}
function HelpOverlay() {
  const keys = useTris(s => s.settings.bindings);
  return <EndRunFrame className="help-dialog">
    <header className="end-run-header"><p className="end-run-mode">How to play</p><h2 id="end-run-title">Make room<span>.</span></h2></header>
    <p className="help-copy">Fit the blocks together. Fill a horizontal row to clear it. Keep the stack below the top.</p>
    <div className="help-modes"><p><strong>Endless</strong>Survive as the blocks fall faster.</p><p><strong>40-line sprint</strong>Clear 40 lines as quickly as you can.</p></div>
    <p className="touch-help">Use Left and Right to move, the curved arrows to rotate, and Drop to place a piece instantly. Hold saves a piece for later.</p>
    <dl className="help-keys keyboard-help">
      <div><dt>Move</dt><dd>{codesLabel(keys.left)} · {codesLabel(keys.right)}</dd></div>
      <div><dt>Rotate</dt><dd>{codesLabel(keys.rotCCW)} · {codesLabel(keys.rotCW)}</dd></div>
      <div><dt>Drop instantly</dt><dd>{codesLabel(keys.hard)}</dd></div>
      <div><dt>Soft drop</dt><dd>{codesLabel(keys.soft)}</dd></div>
      <div><dt>Hold</dt><dd>{codesLabel(keys.hold)}</dd></div>
      <div><dt>Pause</dt><dd>{codesLabel(keys.pause)}</dd></div>
    </dl>
    <p className="help-copy help-small">Personal bests stay on this device. The Top 10 is shared with everyone.</p>
    <button type="button" className="end-run-primary" onClick={() => useTris.getState().setOverlay(null)}>Got it</button>
  </EndRunFrame>;
}

const ACTIONS: Action[] = ["left", "right", "soft", "hard", "rotCCW", "rotCW", "rot180", "hold", "restart", "pause"];

function SettingsOverlay({ ctrl }: { ctrl: Controller | null }) {
  const settings = useTris((s) => s.settings);
  const rebinding = useTris((s) => s.rebinding);
  const tab = useTris((s) => s.settingsTab);
  useEffect(() => { useTris.getState().patch({ settingsTab: "general" }); }, []);

  const settingsPanel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => settingsPanel.current?.focus());
    return () => { cancelAnimationFrame(frame); restoreOverlayFocus(previous); };
  }, []);

  const set = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    useTris.getState().setSettings(next);
    ctrl?.applySettings(next);
  };

  return (
    <div className="overlay overlay-dim overlay-settings" onClick={e => { if (e.target === e.currentTarget) useTris.getState().setOverlay(null); }}>
      <div className="settings-panel" role="dialog" aria-modal="true" aria-label="Settings" ref={settingsPanel} tabIndex={-1} onKeyDown={e => {
        if (e.key !== "Tab") return;
        const controls = settingsPanel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)');
        if (!controls?.length) return;
        const first = controls[0], last = controls[controls.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === settingsPanel.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || document.activeElement === settingsPanel.current)) { e.preventDefault(); first.focus(); }
      }}>
        <header className="settings-head">
          <p className="kicker">Settings</p>
          <button type="button" className="icon-button dialog-close" aria-label="Close" onClick={() => useTris.getState().setOverlay(null)}><Icon name="close" /></button>
        </header>
        <div className="settings-tabs" role="tablist">
          {(["general", "video", "audio", "game", "controls"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={tab === t ? "tab on" : "tab"}
              onClick={() => useTris.getState().patch({ settingsTab: t as SettingsTab })}
            >
              {{ general: "Basics", video: "Look", audio: "Sound", game: "Game", controls: "Advanced" }[t]}
            </button>
          ))}
        </div>
        <SettingsBody tab={tab} set={set} settings={settings} rebinding={rebinding} ctrl={ctrl} />
        <footer className="settings-foot">
          <button
            type="button"
            className="menu-btn"
            onClick={() => {
              const next: Settings = {
                ...DEFAULT_SETTINGS,
                bindings: {
                  left: [...DEFAULT_SETTINGS.bindings.left],
                  right: [...DEFAULT_SETTINGS.bindings.right],
                  soft: [...DEFAULT_SETTINGS.bindings.soft],
                  hard: [...DEFAULT_SETTINGS.bindings.hard],
                  rotCCW: [...DEFAULT_SETTINGS.bindings.rotCCW],
                  rotCW: [...DEFAULT_SETTINGS.bindings.rotCW],
                  hold: [...DEFAULT_SETTINGS.bindings.hold],
                  restart: [...DEFAULT_SETTINGS.bindings.restart],
                  pause: [...DEFAULT_SETTINGS.bindings.pause],
                  rot180: [...DEFAULT_SETTINGS.bindings.rot180],
                },
              };
              saveSettings(next);
              useTris.getState().setSettings(next);
              ctrl?.applySettings(next);
            }}
          >
            Reset to defaults
          </button>
        </footer>
      </div>
    </div>
  );
}

function SettingsBody({
  tab,
  set,
  settings,
  rebinding,
  ctrl,
}: {
  tab: SettingsTab;
  set: (p: Partial<Settings>) => void;
  settings: Settings;
  rebinding: Action | null;
  ctrl: Controller | null;
}) {
  if (tab === "general") return <div className="settings-body">
    <Slider label="Volume" min={0} max={100} step={1} value={Math.round(settings.master * 100)} suffix="%" onChange={v => set({master: v / 100})} />
    <Toggle label="Reduced motion" on={settings.reducedMotion} onChange={v => set({reducedMotion:v})} />
    <Toggle label="High-contrast pieces" on={settings.palette === "contrast"} onChange={v => set({palette:v ? "contrast" : "standard"})} />
    <Toggle label="Grid" on={settings.gridVisible} onChange={v => set({gridVisible:v})} />
    <p className="settings-intro keyboard-help">Find keyboard shortcuts and timing in Advanced.</p>
  </div>;
  if (tab === "controls") {
    return (
      <div className="settings-body">
        <ul className="bind-list">
          {ACTIONS.map((a) => (
            <li key={a}>
              <span>{ACTION_LABELS[a]}</span>
              <button
                type="button"
                className={rebinding === a ? "bind-key waiting" : "bind-key"}
                onClick={() => ctrl?.beginRebind(a)}
              >
                {rebinding === a ? "Press a key" : codesLabel(settings.bindings[a])}
              </button>
            </li>
          ))}
        </ul>
        <p className="slider-hint">Presets change timing only. Your key bindings stay the same.</p>
        <div className="preset-row">
          {HANDLING_PRESETS.map((p) => {
            const on =
              settings.dasMs === p.dasMs &&
              settings.arrMs === p.arrMs &&
              settings.sdf === p.sdf &&
              settings.sdfInf === p.sdfInf;
            return (
              <button
                key={p.id}
                type="button"
                className={on ? "bind-key waiting" : "bind-key"}
                onClick={() => set({ dasMs: p.dasMs, arrMs: p.arrMs, sdf: p.sdf, sdfInf: p.sdfInf })}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <Slider
          label="DAS"
          hint="Delay before auto-shift"
          min={0}
          max={400}
          step={1}
          value={settings.dasMs}
          suffix="ms"
          onChange={(v) => set({ dasMs: v })}
        />
        <Slider
          label="ARR"
          hint="Time between shifts · 0 is fastest"
          min={0}
          max={80}
          step={1}
          value={settings.arrMs}
          suffix="ms"
          display={settings.arrMs <= 0 ? "FAST" : undefined}
          onChange={(v) => set({ arrMs: v })}
        />
        <div className="slider-row">
          <div>
            <p className="slider-label">Soft drop</p>
            <p className="slider-hint">Speed multiplier</p>
          </div>
          <div className="slider-ctrl">
            <input
              type="range"
              min={1}
              max={60}
              step={1}
              disabled={settings.sdfInf}
              value={settings.sdf}
              onChange={(e) => set({ sdf: Number(e.target.value), sdfInf: false })}
            />
            <button
              type="button"
              className={settings.sdfInf ? "bind-key waiting" : "bind-key"}
              onClick={() => set({ sdfInf: !settings.sdfInf })}
            >
              {settings.sdfInf ? "INF" : `${settings.sdf}×`}
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (tab === "video") {
    return (
      <div className="settings-body">
        <Toggle label="Fullscreen" on={settings.fullscreen} onChange={(v) => set({ fullscreen: v })} />
        <Toggle label="Screen shake" on={settings.screenShake} onChange={(v) => set({ screenShake: v })} />
        <Toggle label="Reduced motion" on={settings.reducedMotion} onChange={(v) => set({ reducedMotion: v })} />
        <Toggle label="Grid" on={settings.gridVisible} onChange={(v) => set({ gridVisible: v })} />
        <Toggle label="Contrast pieces" on={settings.palette === "contrast"} onChange={(v) => set({ palette: v ? "contrast" : "standard" })} />
        <Slider
          label="Ghost piece"
          hint="Opacity"
          min={0}
          max={100}
          step={5}
          value={Math.round(settings.ghostOpacity * 100)}
          suffix="%"
          onChange={(v) => set({ ghostOpacity: v / 100 })}
        />
      </div>
    );
  }
  if (tab === "audio") {
    return (
      <div className="settings-body">
        <Slider label="Master" min={0} max={100} step={1} value={Math.round(settings.master * 100)} suffix="%" onChange={(v) => set({ master: v / 100 })} />
        <Slider label="Music" min={0} max={100} step={1} value={Math.round(settings.music * 100)} suffix="%" onChange={(v) => set({ music: v / 100 })} />
        <Slider label="SFX" min={0} max={100} step={1} value={Math.round(settings.sfx * 100)} suffix="%" onChange={(v) => set({ sfx: v / 100 })} />
      </div>
    );
  }
  return (
    <div className="settings-body">
      <Toggle label="Show next pieces" on={settings.showNext} onChange={(v) => set({ showNext: v })} />
      <Slider
        label="Next queue"
        hint="Pieces displayed"
        min={1}
        max={6}
        step={1}
        value={settings.nextCount}
        suffix=""
        onChange={(v) => set({ nextCount: v })}
      />
    </div>
  );
}

function Slider({
  label,
  hint,
  min,
  max,
  step,
  value,
  suffix,
  display,
  onChange,
}: {
  label: string;
  hint?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  suffix: string;
  display?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="slider-row">
      <div>
        <p className="slider-label">{label}</p>
        {hint ? <p className="slider-hint">{hint}</p> : null}
      </div>
      <div className="slider-ctrl">
        <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <span className="slider-val">
          {display ?? `${value}${suffix}`}
        </span>
      </div>
    </div>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" className="toggle-row" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span>{label}</span>
      <span className={on ? "switch on" : "switch"} />
    </button>
  );
}

export function TouchBar({ ctrl }: { ctrl: Controller | null }) {
  const phase = useTris((s) => s.phase);
  const overlay = useTris((s) => s.overlay);
  const heldPointers = useRef(new Map<number, string>());
  useEffect(() => {
    const held = heldPointers.current;
    return () => {
      for (const code of held.values()) ctrl?.input.onKeyUp(code);
      held.clear();
    };
  }, [ctrl, phase, overlay]);

  if (phase === "ready" || phase === "over") return null;
  const down = (action: Action) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (phase !== "playing" || overlay || !ctrl) return;
    const code = ctrl.input.settings.bindings[action][0];
    if (!code) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const alreadyHeld = [...heldPointers.current.values()].includes(code);
    heldPointers.current.set(e.pointerId, code);
    if (!alreadyHeld) ctrl.input.onKeyDown(code);
  };
  const up = (e: React.PointerEvent<HTMLButtonElement>) => {
    const code = heldPointers.current.get(e.pointerId);
    heldPointers.current.delete(e.pointerId);
    if (code && ![...heldPointers.current.values()].includes(code)) ctrl?.input.onKeyUp(code);
  };
  const activate = (action: Action) => (e: React.MouseEvent<HTMLButtonElement>) => {
    // Pointer presses are handled above; preserve keyboard/screen-reader activation.
    if (e.detail !== 0 || phase !== "playing" || overlay || !ctrl) return;
    const code = ctrl.input.settings.bindings[action][0];
    if (code) { ctrl.input.onKeyDown(code); ctrl.input.onKeyUp(code); }
  };
  const controls: { action: Action; symbol: string; label: string; name: string }[] = [
    { action: "left", symbol: "←", label: "Left", name: "Move left" },
    { action: "soft", symbol: "↓", label: "Soft drop", name: "Soft drop" },
    { action: "right", symbol: "→", label: "Right", name: "Move right" },
    { action: "hold", symbol: "⇄", label: "Hold", name: "Hold piece" },
    { action: "rotCCW", symbol: "↶", label: "Rotate", name: "Rotate counterclockwise" },
    { action: "rotCW", symbol: "↷", label: "Rotate", name: "Rotate clockwise" },
    { action: "rot180", symbol: "180°", label: "Turn", name: "Rotate 180 degrees" },
    { action: "hard", symbol: "⇣", label: "Drop", name: "Hard drop" },
  ];
  return (
    <fieldset disabled={phase !== "playing" || !!overlay} className="touch-bar" aria-label="Touch controls" onContextMenu={e => e.preventDefault()}>
      {controls.map(({ action, symbol, label, name }) => (
        <button key={action} type="button" className={`touch-btn touch-${action}`} aria-label={name}
          onPointerDown={down(action)} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onClick={activate(action)}>
          <span className="touch-symbol" aria-hidden="true">{symbol}</span>
          <span className="touch-label" aria-hidden="true">{label}</span>
        </button>
      ))}
    </fieldset>
  );
}

export function PrefersReducedSync() {
  const applied = useRef(false);
  useEffect(() => {
    if (applied.current) return;
    applied.current = true;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches && !useTris.getState().settings.reducedMotion) {
      const s = { ...useTris.getState().settings, reducedMotion: true };
      useTris.getState().setSettings(s);
    }
  }, []);
  return null;
}
