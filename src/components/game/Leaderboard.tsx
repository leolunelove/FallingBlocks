import { restoreOverlayFocus } from "./overlayFocus";
import { Icon } from "./Icon";
import { nicknameError } from "@/lib/game/nickname";
import { useEffect, useRef, useState } from "react";
import { getLeaderboard, rememberNickname, savedNickname, type LeaderboardEntry } from "@/lib/game/leaderboard";
import { formatScore, formatSprintTime, useTris } from "@/lib/game/store";
import { eligibleForLeaderboard, submitScore } from "@/lib/game/submissions";
import type { GameMode, RunRecord } from "@/lib/game/types";

export function Leaderboard() {
  const initialMode = useTris(s => s.mode);
  const [mode, setMode] = useState<GameMode>(initialMode);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [status, setStatus] = useState("loading");
  const [refresh, setRefresh] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => restoreOverlayFocus(previous);
  }, []);
  useEffect(() => {
    const abort = new AbortController();
    let active = true;
    const timeout = setTimeout(() => abort.abort(), 12000);
    setStatus("loading"); setEntries([]);
    getLeaderboard(mode, abort.signal).then(data => {
      if (active && !abort.signal.aborted) { setEntries(data.entries.slice(0, 10)); setStatus("ready"); }
    }).catch(() => { if (active) setStatus("error"); }).finally(() => clearTimeout(timeout));
    return () => { active = false; clearTimeout(timeout); abort.abort(); };
  }, [mode, refresh]);
  return <div className="overlay overlay-dim overlay-chrome leaderboard-overlay" onClick={e => { if (e.target === e.currentTarget) useTris.getState().setOverlay(null); }}>
    <div className="leaderboard-panel" role="dialog" aria-modal="true" aria-labelledby="leaderboard-title" ref={panelRef} onKeyDown={e => {
      if (e.key !== "Tab") return;
      const controls = panelRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      if (!controls?.length) return;
      const first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }}>
      <header className="leaderboard-head"><div><p className="ready-eyebrow">WORLDWIDE / TOP 10</p><h2 id="leaderboard-title">Leaderboard</h2></div><button ref={closeRef} type="button" className="icon-button dialog-close" aria-label="Close" onClick={() => useTris.getState().setOverlay(null)}><Icon name="close" /></button></header>
      <div className="mode-picker" role="group" aria-label="Leaderboard mode">{(["endless", "sprint"] as const).map(m => <button type="button" key={m} aria-pressed={m === mode} onClick={() => setMode(m)}><Icon name={m} />{m === "endless" ? "Endless" : "40-line sprint"}</button>)}</div>
      <p className="leaderboard-note">{mode === "endless" ? "Highest scores. One personal best per player." : "Fastest finishes. One personal best per player."}</p>
      <div aria-live="polite" className="leaderboard-content">
        {status === "loading" ? <p className="leaderboard-empty">Loading the top 10…</p> : status === "error" ? <div className="leaderboard-empty"><p>Couldn’t load the leaderboard.</p><button type="button" className="menu-btn" onClick={() => setRefresh(n => n + 1)}>Try again</button></div> : entries.length === 0 ? <div className="leaderboard-empty"><strong>The first spot is yours to chase.</strong><p>{mode === "sprint" ? "Finish 40 lines, then post your time." : "Finish a run, then post your score."}</p></div> : <table className="leaderboard-table"><caption className="sr-only">Top 10 {mode === "endless" ? "scores" : "sprint times"}</caption><thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">{mode === "endless" ? "Score" : "Time"}</th></tr></thead><tbody>{entries.map((entry, index) => <tr key={entry.id} className={entry.isPlayer ? "is-player" : undefined}><td className="rank-number">{String(index + 1).padStart(2, "0")}</td><th scope="row">{entry.nickname}{entry.isPlayer ? <span className="player-you">You</span> : null}</th><td>{mode === "endless" ? formatScore(entry.score) : formatSprintTime(entry.time_ms)}</td></tr>)}</tbody></table>}
      </div>
    </div>
  </div>;
}

export function ResultPosting({ run }: { run: RunRecord }) {
  const status = useTris(s => s.submissionStatus);
  const posted = useTris(s => s.postedResult);
  const session = useTris(s => s.rankedState);
  const open = useTris(s => s.setOverlay);
  if (!eligibleForLeaderboard(run)) return null;
  if (session === "offline") return <span>Leaderboard offline · Saved locally</span>;
  if (status === "sending") return <span>Posting your result…</span>;
  if (!posted) return <button type="button" onClick={() => open("submission")}>
    <Icon name="upload" />{status === "error" ? "Couldn’t post · Try again" : "Post to leaderboard"}<Icon name="right" />
  </button>;

  const { nickname, rank, improved } = posted;
  const place = rank ? rank + (["", "st", "nd", "rd"][rank] ?? "th") : null;
  return <>
    <button type="button" className="finish-posted" onClick={() => open("submission")} title="Change name">
      <Icon name="check" /><span>Posted as <strong>{nickname}</strong></span>
    </button>
    <button type="button" onClick={() => open("leaderboard")}>
      {place ? improved ? `${place} worldwide` : `Best is ${place}` : "Outside Top 10"}<Icon name="right" />
    </button>
  </>;
}

export function SubmitScore() {
  const run = useTris(s => s.lastRun);
  const runId = useTris(s => s.rankedRunId);
  const session = useTris(s => s.rankedState);
  const status = useTris(s => s.submissionStatus);
  const message = useTris(s => s.submissionMessage);
  const close = useTris(s => s.setOverlay);
  const [nickname, setNickname] = useState(savedNickname);
  const [editing] = useState(status === "done");
  const sending = status === "sending";
  useEffect(() => {
    if (!editing && status === "done") close(null);
  }, [status, editing, close]);
  if (!run || !runId) return null;
  const action = editing ? "Change name" : run.mode === "sprint" ? "Post time" : "Post score";
  return <>
    <header className="end-run-header"><p className="end-run-mode">Leaderboard</p><h2 id="end-run-title">{action}</h2></header>
    <form className="submit-score" onKeyDown={e => {
      if (e.key === "Escape") { e.stopPropagation(); close(null); }
    }} onSubmit={e => {
      e.preventDefault();
      if (nicknameError(nickname)) return;
      if (editing) {
        rememberNickname(nickname);
        close(null);
      } else if (!sending && session === "ready") {
        void submitScore(runId, run, nickname);
      }
    }}>
      <label htmlFor="leaderboard-name">Your leaderboard name</label>
      <input id="leaderboard-name" value={nickname} onChange={e => {
        setNickname(e.target.value);
        e.currentTarget.setCustomValidity(nicknameError(e.target.value) ?? "");
      }} minLength={2} maxLength={16} placeholder="Player name" autoComplete="nickname" required disabled={sending} />
      <p className="submission-message">{editing ? "This name will be used for future runs." : "Your name and result will be public. We’ll remember this name on this device and post future runs automatically."}</p>
      <p role="status" className="submission-message">{session === "offline" ? "Leaderboard offline. Your result is saved locally." : status === "error" ? message : null}</p>
      <button className="end-run-primary" type="submit" disabled={session !== "ready" || sending}>
        {editing ? "Save name" : session === "pending" ? "Connecting…" : sending ? "Posting…" : status === "error" ? "Try again" : action}
      </button>
    </form>
  </>;
}
