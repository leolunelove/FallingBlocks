import { useRef } from "react";
import type { Controller } from "@/lib/game/controller";
import { loadRecords } from "@/lib/game/records";
import { DEFAULT_SETTINGS } from "@/lib/game/settings";
import { formatSprintTime, useTris } from "@/lib/game/store";
import { Icon } from "./Icon";
import { LogoMark } from "./LogoMark";

export function SoundButton({ ctrl }: { ctrl: Controller | null }) {
  const settings = useTris(s => s.settings);
  const volume = useRef(DEFAULT_SETTINGS.master);
  const muted = settings.master === 0;
  const label = muted ? "Unmute sound" : "Mute sound";
  return <button type="button" className="icon-button" aria-label={label} title={label} onClick={e => {
    if (!muted) volume.current = settings.master;
    const next = { ...settings, master: muted ? volume.current : 0 };
    useTris.getState().setSettings(next);
    ctrl?.applySettings(next);
    if (e.detail) e.currentTarget.blur();
  }}><Icon name={muted ? "muted" : "sound"} /></button>;
}

export function Launcher({ ctrl }: { ctrl: Controller | null }) {
  const mode = useTris(s => s.mode);
  const records = useTris(s => s.records);
  const setOverlay = useTris(s => s.setOverlay);
  const sprint = mode === "sprint";
  const best = sprint
    ? records.sprintBestMs && formatSprintTime(records.sprintBestMs)
    : records.highScore && records.highScore.toLocaleString("en-US");

  return <main className="launcher">
    <div className="launch-brand">
      <LogoMark className="launch-mark" animated />
      <h1>Falling<span>Blocks</span></h1>
    </div>
    <div className="launch-actions">
      <div className="mode-caption" role="status">
        <p id="mode-description">{best ? <>Personal best <strong>{best}</strong></> : sprint ? "Clear 40 lines as fast as you can." : "Clear lines and chase your high score."}</p>
      </div>
      <div className="mode-picker" role="group" aria-label="Game mode">
        {(["endless", "sprint"] as const).map(m =>
          <button key={m} type="button" aria-pressed={mode === m} onClick={e => {
            useTris.getState().patch({ mode: m, records: loadRecords(m) });
            // A pointer selection should leave Space available to start.
            if (e.detail) e.currentTarget.blur();
          }}>
            <Icon name={m} />{m === "endless" ? "Endless" : "40-line sprint"}
          </button>
        )}
      </div>
      <button type="button" className="play-button" disabled={!ctrl} aria-describedby="mode-description" onClick={() => ctrl?.start()}>
        <Icon name="play" /> Play <kbd aria-hidden="true">Space</kbd>
      </button>
    </div>
    <footer className="launch-links">
      <button type="button" onClick={() => setOverlay("help")}><Icon name="help" />How to play</button>
      <button type="button" onClick={() => setOverlay("updates")}><Icon name="updates" />Updates</button>
    </footer>
  </main>;
}
