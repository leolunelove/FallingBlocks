import { memo, useEffect, useRef } from "react";
import type { Controller } from "@/lib/game/controller";
import { codesLabel } from "@/lib/game/settings";
import { formatSprintTime, formatTime, useTris } from "@/lib/game/store";
import { Icon } from "./Icon";
import { ResultPosting } from "./Leaderboard";
import { LogoMark } from "./LogoMark";
import { restoreOverlayFocus } from "./overlayFocus";

const cup = [
  "..aaaaa..", "yyayyyoyy", "y.ayyyo.y", "y.ayyyo.y", ".oyaayoo.",
  "...oyo...", "....o....", "....y....", "..yyyyy..",
];
const stack = ["b.....", "bb..yy", "bgg.yy", "ggmmmm"];
const colors: Record<string, string> = {
  a: "#ffe8ab", y: "#ffcf75", o: "#eda657",
  b: "#95afe7", m: "#d793a3", g: "#9ccaae",
};

const FinishArt = memo(function FinishArt({ best }: { best: boolean }) {
  const rows = best ? cup : stack;
  const step = best ? 11 : 17;
  return <svg className="finish-art" viewBox="0 0 148 98" aria-hidden="true">
    {rows.map((row, y) => [...row].map((tile, x) => tile === "." ? null : (
      <rect key={y * 10 + x} x={(best ? 25 : 23) + x * step} y={(best ? 0 : 31) + y * step}
        width={best ? 10 : 15.5} height={best ? 10 : 15.5} rx={best ? 2 : 2.5}
        fill={colors[tile]} className={best ? "cup-tile" : undefined}
        style={best ? { animationDelay: `${(8 - y) * 35 + Math.abs(4 - x) * 14}ms` } : undefined} />
    )))}
    {best ? [[9,44,7],[134,3,6],[122,69,5],[38,81,3.5]].map(([x,y,size], i) =>
      <g key={i} transform={`translate(${x} ${y}) scale(${size})`}>
        <path className="cup-glint" style={{ animationDelay: `${420 + i * 52}ms` }}
          fill={i < 2 ? "#ffdf9e" : "#c5bfff"} d="M0 -1.3Q.1 -.15 1 0Q.1 .12 0 1.3Q-.11 .12 -1 0Q-.12 -.12 0 -1.3" />
      </g>
    ) : <>
      <rect x="66" y="-1" width="30" height="30" rx="5" fill="#c7c3ff" transform="rotate(15 81 14)" />
      <rect x="65" y="39" width="31" height="4" rx="2" fill="#aaa5e0" />
    </>}
  </svg>;
});

function comparison(sprint: boolean, previous: number | null, value: number, best: boolean) {
  if (!previous) return null;
  if (!best) return <>Best {sprint ? formatSprintTime(previous) : previous.toLocaleString("en-US")}</>;
  if (!sprint) return <em>+{(value - previous).toLocaleString("en-US")} pts</em>;
  const hundredths = Math.floor(previous / 10) - Math.floor(value / 10);
  return <em>{hundredths ? (hundredths / 100).toFixed(2) + "s" : "<0.01s"} faster</em>;
}

export function ResultsScreen({ ctrl }: { ctrl: Controller | null }) {
  const run = useTris(s => s.lastRun);
  const best = useTris(s => s.newBest);
  const previous = useTris(s => s.previousBest);
  const restartKeys = useTris(s => s.settings.bindings.restart);
  const overlay = useTris(s => s.overlay);
  const open = useTris(s => s.setOverlay);
  const screen = useRef<HTMLDivElement>(null);

  useEffect(() => {
    screen.current?.focus({ preventScroll: true });
    return () => restoreOverlayFocus(null);
  }, []);
  if (!run) return null;
  const sprint = run.mode === "sprint";
  const finished = sprint && run.completed;
  const incomplete = sprint && !finished;
  const remaining = 40 - run.lines;
  const title = incomplete ? "Sprint incomplete" : best ? (sprint ? "New fastest time" : "New personal best") : finished ? "Sprint complete" : "Run over";
  const score = run.score.toLocaleString("en-US");
  const value = incomplete ? `${run.lines} / 40` : finished ? formatSprintTime(run.timeMs) : score;
  const detail = incomplete
    ? `${remaining} ${remaining === 1 ? "line" : "lines"} short`
    : comparison(sprint, previous, finished ? run.timeMs : run.score, best);
  const stats = [
    incomplete ? ["Time", formatSprintTime(run.timeMs)] : ["Lines", sprint ? "40 / 40" : run.lines],
    sprint ? ["Score", score] : ["Level", run.level],
    sprint ? ["Pieces", run.pieces] : ["Time", formatTime(run.timeMs)],
  ];

  return <div ref={screen} className="finish-screen" role="dialog" aria-modal="true" inert={!!overlay} aria-hidden={!!overlay}
    aria-labelledby="finish-title finish-value" tabIndex={-1}>
    <header>
      <div className="wordmark"><LogoMark className="brand-icon" /><span>Falling<span className="wordmark-blocks">Blocks</span></span></div>
      <button type="button" className="top-ten" onClick={() => open("leaderboard")}><Icon name="trophy" />Top 10</button>
    </header>
    <section className="finish-summary">
      <FinishArt best={best} />
      <h2 id="finish-title" className={best ? "finish-record" : undefined}>{title}</h2>
      <p id="finish-value" className={value.length > 8 ? "finish-long" : finished || value.length > 6 ? "finish-time" : undefined}>
        <span className="sr-only">{incomplete ? "Lines cleared " : finished ? "Finish time " : "Final score "}</span>{value}
      </p>
      <p className="finish-mode"><Icon name={sprint ? "sprint" : "endless"} />{sprint ? "40-line sprint" : "Endless"}
        {detail && <><span aria-hidden="true" />{detail}</>}
      </p>
      <dl>{stats.map(([label, stat]) => <div key={label}><dt>{label}</dt><dd>{stat}</dd></div>)}</dl>
      <button type="button" className="play-button" onClick={() => ctrl?.restart()}>
        <Icon name="replay" />Play again{restartKeys.length > 0 && <kbd aria-hidden="true">{codesLabel(restartKeys)}</kbd>}
      </button>
      <nav>
        <button type="button" onClick={() => open("results")}><Icon name="details" />Run details</button>
        <button type="button" onClick={() => ctrl?.quit()}><Icon name="swap" />Change mode</button>
      </nav>
    </section>
    <footer aria-live="polite"><ResultPosting run={run} /></footer>
  </div>;
}
