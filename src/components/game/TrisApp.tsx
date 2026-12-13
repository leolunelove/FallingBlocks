import { useEffect, useRef, useState } from "react";
import { createController, type Controller } from "@/lib/game/controller";
import { formatScore, formatTime, formatSprintTime, useTris } from "@/lib/game/store";
import { MiniPiece } from "./MiniPiece";
import { Icon } from "./Icon";
import { Launcher, SoundButton } from "./Launcher";
import { codeLabel } from "@/lib/game/settings";
import { LogoMark } from "./LogoMark";
import { ChromeOverlays, PlayOverlays, PrefersReducedSync, TouchBar } from "./Overlays";

export function TrisApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [ctrl, setCtrl] = useState<Controller | null>(null);

  const mode = useTris((s) => s.mode);
  const phase = useTris((s) => s.phase);
  const score = useTris((s) => s.score);
  const lines = useTris((s) => s.lines);
  const level = useTris((s) => s.level);
  const hold = useTris((s) => s.hold);
  const holdLocked = useTris((s) => s.holdLocked);
  const next = useTris((s) => s.next);
  const newBest = useTris((s) => s.newBest);
  const records = useTris((s) => s.records);
  const settings = useTris((s) => s.settings);
  const overlay = useTris((s) => s.overlay);

  useEffect(() => {
    if (!canvasRef.current || !stageRef.current) return;
    const c = createController({ canvas: canvasRef.current, stage: stageRef.current });
    setCtrl(c);
    return () => c.destroy();
  }, []);

  useEffect(() => {
    if (!ctrl) return;
    if (overlay && useTris.getState().phase === "playing") ctrl.pause();
    if (overlay !== "settings") ctrl.cancelRebind();
  }, [overlay, ctrl]);

  const nextShown = settings.showNext ? next.slice(0, settings.nextCount) : [];

  const ready = phase === "ready";
  const modalOpen = !!overlay || phase === "paused" || phase === "over";
  const { bindings } = settings;
  const key = (a: keyof typeof bindings) => bindings[a][0] ? codeLabel(bindings[a][0]) : "—";
  const setOverlay = useTris(s => s.setOverlay);
  return (
    <div className={`tris-root${ready ? " is-ready" : ""}${settings.reducedMotion ? " motion-reduced" : ""}`}>
      <PrefersReducedSync />
      <div className="backdrop" aria-hidden="true" />
      <header className="tris-top" inert={modalOpen} aria-hidden={modalOpen}>
        {ready ? (
          <button type="button" className="top-ten" onClick={() => setOverlay("leaderboard")}><Icon name="trophy" />Top 10</button>
        ) : (
          <h1 className="wordmark" aria-label="FallingBlocks">
            <LogoMark className="brand-icon" /><span>Falling<span className="wordmark-blocks">Blocks</span></span>
          </h1>
        )}
        {!ready && <span className="edition-label"><Icon name={mode} />{mode === "sprint" ? "40-line sprint" : "Endless"}</span>}
        <nav className="top-nav" aria-label="Game controls">
          <SoundButton ctrl={ctrl} />
          {ready ? <button type="button" className="icon-button" aria-label="Settings" title="Settings" onClick={() => setOverlay("settings")}><Icon name="settings" /></button> : <>
            <button type="button" className="icon-button pause-link" aria-label="Pause" onClick={() => ctrl?.pause()}><Icon name="pause" /></button>
            <button type="button" className="icon-button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => { if (phase === "playing") ctrl?.pause(); setOverlay("menu"); }}><Icon name="menu" /></button>
          </>}
        </nav>
      </header>

      {ready && <Launcher ctrl={ctrl} />}
      <main className="tris-stage" aria-hidden={ready} inert={!!overlay || phase !== "playing"}>
        <aside className="rail rail-left">
          <section className="slot">
            <p className="slot-label">Hold <span className="key-hint">{key("hold")}</span></p>
            <div className="slot-box">
              {!hold && <span className="empty-hold" aria-hidden="true">–</span>}
              <MiniPiece id={hold} dimmed={holdLocked} size={16} palette={settings.palette} />
            </div>
          </section>
          <section className="stat-block">
            <p className="slot-label">
              Score
              {newBest && phase !== "ready" ? <span className="best-inline">NEW BEST</span> : null}
            </p>
            <p className="stat-num stat-score">{formatScore(score)}</p>
            {mode === "sprint" ? <p className="stat-sub">BEST {records.sprintBestMs ? formatSprintTime(records.sprintBestMs) : "—"}</p> : records.highScore > 0 ? <p className="stat-sub">BEST {formatScore(records.highScore)}</p> : null}
          </section>
          <div className="stat-row">
            <section>
              <p className="slot-label">Level</p>
              <p className="stat-num">{String(level).padStart(2, "0")}</p>
            </section>
            <section>
              <p className="slot-label">Lines</p>
              <p className="stat-num">{mode === "sprint" ? `${Math.min(lines, 40)}/40` : String(lines).padStart(3, "0")}</p>
            </section>
          </div>
          <ClockAndPace />
        </aside>

        <div className="well-wrap" ref={stageRef}>
          <div className="well">
            <canvas ref={canvasRef} className="playfield" tabIndex={-1} aria-label={`FallingBlocks game board. Move with ${key("left")} and ${key("right")}, rotate with ${key("rotCW")}, drop with ${key("hard")}.`} />
            {mode === "sprint" && phase !== "ready" ? <div className="sprint-progress" role="progressbar" aria-label="Sprint lines cleared" aria-valuenow={Math.min(lines, 40)} aria-valuemin={0} aria-valuemax={40}><span style={{ width: `${Math.min(lines / 40, 1) * 100}%` }} /></div> : null}
            <PlayOverlays ctrl={ctrl} />
          </div>
        </div>

        <aside className="rail rail-right">
          <section className="slot">
            <p className="slot-label">Next</p>
            <div className="next-stack">
              {nextShown.length === 0 ? (
                <div className="slot-box muted" />
              ) : (
                nextShown.map((id, i) => (
                  <div className="slot-box next-item" key={`${id}-${i}`}>
                    <MiniPiece id={id} size={i === 0 ? 16 : 12} palette={settings.palette} />
                  </div>
                ))
              )}
            </div>
          </section>
          <div className="control-guide">
            <p><kbd>{key("left")} {key("right")}</kbd> Move</p>
            <p><kbd>{key("rotCCW")} {key("rotCW")}</kbd> Rotate</p>
            <p><kbd>{key("soft")}</kbd> Soft drop</p>
            <p><kbd>{key("hard")}</kbd> Drop</p>
            <p><kbd>{key("pause")}</kbd> Pause</p>
          </div>
        </aside>
      </main>

      <div className="mobile-stats" aria-hidden={ready}>
        <section>
          <p className="slot-label">Score</p>
          <p className="stat-num">{formatScore(score)}</p>
        </section>
        <section>
          <p className="slot-label">Level</p>
          <p className="stat-num">{String(level).padStart(2, "0")}</p>
        </section>
        <section>
          <p className="slot-label">Lines</p>
          <p className="stat-num">{mode === "sprint" ? `${Math.min(lines, 40)}/40` : String(lines).padStart(3, "0")}</p>
        </section>
        <section>
          <p className="slot-label">Time</p>
          <MobileClock />
        </section>
      </div>

      <TouchBar ctrl={ctrl} />
      <ChromeOverlays ctrl={ctrl} />

    </div>
  );
}

function ClockAndPace() {
  const time = useTris(s => formatTime(s.timeMs));
  const pace = useTris(s => s.timeMs > 400 ? (s.pieces / (s.timeMs / 1000)).toFixed(2) : "—");
  const pieces = useTris(s => s.pieces);
  return (
    <div className="stat-row">
      <section>
        <p className="slot-label">Time</p>
        <p className="stat-num">{time}</p>
      </section>
      <section>
        <p className="slot-label">Pace</p>
        <p className="stat-num">{pace}</p>
        <p className="stat-sub">{pieces} pcs</p>
      </section>
    </div>
  );
}

function MobileClock() {
  const time = useTris(s => formatTime(s.timeMs));
  return <p className="stat-num">{time}</p>;
}
