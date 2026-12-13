import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const cache = resolve('node_modules/.cache');
mkdirSync(cache, { recursive: true });
const out = mkdtempSync(join(cache, '3tris-controller-'));
try {
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '--module', 'commonjs', '--target', 'es2022', '--skipLibCheck', '--outDir', out, 'src/lib/game/controller.ts']);
  writeFileSync(join(out, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  let now = 0, nextFrame = 0, paints = 0;
  const frames = new Map(), windowEvents = new Map(), documentEvents = new Map();
  const listeners = map => ({ addEventListener: (name, fn) => map.set(name, fn), removeEventListener: name => map.delete(name) });
  globalThis.window = { ...listeners(windowEvents), devicePixelRatio: 1 };
  globalThis.document = { ...listeners(documentEvents), hidden: false, documentElement: { clientWidth: 800 } };
  globalThis.localStorage = { getItem: () => null, setItem: () => {} };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [] } });
  globalThis.performance = { now: () => now };
  globalThis.requestAnimationFrame = fn => { frames.set(++nextFrame, fn); return nextFrame; };
  globalThis.cancelAnimationFrame = id => frames.delete(id);
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  globalThis.getComputedStyle = () => ({ paddingTop: '0', paddingBottom: '0', paddingLeft: '0', paddingRight: '0', columnGap: '0' });
  globalThis.fetch = async () => { throw new Error('Offline test'); };
  const { GameAudio } = require(join(out, 'audio.js'));
  for (const name of Object.getOwnPropertyNames(GameAudio.prototype)) {
    if (name !== 'constructor') GameAudio.prototype[name] = () => {};
  }
  const context = new Proxy({}, { get: (_, key) => key === 'fillRect' ? () => paints++ : key === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {} });
  const canvas = { style: {}, getContext: () => context };
  const stage = { parentElement: { clientWidth: 800, clientHeight: 600, querySelectorAll: () => [] } };
  const { createController } = require(join(out, 'controller.js'));
  const { useTris } = require(join(out, 'store.js'));
  const ctrl = createController({ canvas, stage });
  const advance = (count = 1) => {
    for (let i = 0; i < count; i++) {
      now += 1000 / 60;
      const pending = [...frames.values()]; frames.clear();
      for (const fn of pending) fn(now);
    }
  };
  advance();
  const idlePaints = paints;
  advance(120);
  assert.equal(paints, idlePaints, 'Ready screen must not repaint a static board');
  ctrl.start(); advance(12);
  assert.ok(paints > idlePaints, 'Playing must render');
  const next = useTris.getState().next;
  advance(20);
  assert.equal(useTris.getState().next, next, 'Clock updates must preserve unchanged next previews');
  ctrl.pause(); advance(60);
  const pausedPaints = paints, pausedTime = ctrl.engine.timeMs;
  advance(120);
  assert.equal(paints, pausedPaints, 'Paused screen must not repaint a static board');
  assert.equal(ctrl.engine.timeMs, pausedTime);
  ctrl.applySettings({ ...useTris.getState().settings, gridVisible: false }); advance();
  assert.ok(paints > pausedPaints, 'Settings must redraw even while paused');
  useTris.getState().setOverlay('menu');
  const press = code => windowEvents.get('keydown')({code, target:null, preventDefault(){}});
  press('KeyR');
  assert.equal(ctrl.engine.phase,'paused','Menu must block restart shortcuts');
  assert.equal(useTris.getState().overlay,'menu');
  press('Escape');
  assert.equal(useTris.getState().overlay,null,'Escape closes the menu');
  assert.equal(ctrl.engine.phase,'paused','Closing menu must not resume the game');
  ctrl.resume(); advance();
  const release = code => windowEvents.get('keyup')({code});
  const tap = code => { press(code); release(code); };
  const runId = () => useTris.getState().rankedRunId;
  const originalId = runId();
  press('KeyR'); advance(25); release('KeyR'); advance(12);
  assert.equal(runId(),originalId,'A short press must not restart');
  assert.equal(useTris.getState().holdingRestart,false);
  press('KeyR'); advance(14); ctrl.pause(); advance(30); ctrl.resume(); release('KeyR');
  assert.equal(runId(),originalId,'Pause cancels a restart in progress');
  press('KeyR'); advance(31);
  assert.notEqual(runId(),originalId,'Holding restart starts a new run');
  const newId = runId();
  advance(32); release('KeyR');
  assert.equal(runId(),newId,'Holding does not repeat');
  const hiddenTime = ctrl.engine.timeMs;
  document.hidden = true; documentEvents.get('visibilitychange')();
  assert.equal(frames.size, 0, 'Hidden tab must stop the frame loop');
  assert.equal(ctrl.engine.phase, 'paused');
  now += 60000;
  document.hidden = false; documentEvents.get('visibilitychange')(); advance();
  assert.equal(ctrl.engine.timeMs, hiddenTime, 'Returning must not advance the paused clock');
  ctrl.resume(); advance();
  assert.ok(ctrl.engine.timeMs > pausedTime);
  // Feedback is independent of the board geometry and expires while idle.
  for (const rows of [1, 4]) {
    ctrl.restart();
    for (let y = 40 - rows; y < 40; y++) {
      ctrl.engine.grid[y] = Array.from({ length: 10 }, (_, x) => x === 4 ? null : { id: 'T', lockedAt: 0 });
    }
    ctrl.engine.active = { id: 'I', x: 2, y: 20, rot: 1, lastKick: 0 };
    const spawnX = ctrl.engine.peekNext(1)[0] === 'O' ? 4 : 3;
    ctrl.engine.hardDrop();
    advance(3);
    tap(rows === 1 ? 'ArrowLeft' : 'ArrowRight');
    if (rows === 4) tap('ArrowRight');
    assert.deepEqual(useTris.getState().clearFeedback, rows === 1
      ? { label: 'SINGLE', gain: 100 } : { label: 'QUAD', gain: 800 });
    advance(10);
    assert.equal(ctrl.engine.active.x,spawnX+(rows === 1 ? -1 : 2),'Taps during a clear apply once to the next piece');
    advance(50);
    assert.equal(useTris.getState().clearFeedback, null, 'Score label expires without waiting for another input');
  }
  ctrl.quit();
  let savedMode;
  globalThis.localStorage.setItem = (key,value) => { if (key === 'fallingblocks-mode') savedMode = value; };
  useTris.getState().selectMode('sprint');
  assert.equal(savedMode,'sprint');
  ctrl.start(); advance(25);
  assert.equal(useTris.getState().pieces,0);
  ctrl.engine.holdPiece(); advance(4);
  assert.equal(useTris.getState().pieces,0,'Holding does not place a piece');
  ctrl.engine.hardDrop(); advance(4);
  assert.equal(useTris.getState().pieces,1);
  ctrl.restart(); advance(4);
  globalThis.localStorage.getItem = key => key === '3tris-sprint-records-v1' ? '{"sprintBestMs":52000}' : null;
  ctrl.engine.lines = 38;
  ctrl.engine.timeMs = 45000;
  for (let y = 38; y < 40; y++) {
    ctrl.engine.grid[y] = Array.from({length:10}, (_,x) => x === 4 ? null : {id:'T',lockedAt:0});
  }
  ctrl.engine.active = {id:'I',x:2,y:20,rot:1,lastKick:0};
  ctrl.engine.hardDrop(); advance(10);
  const finished = useTris.getState();
  assert.equal(finished.newBest,true);
  assert.equal(finished.previousBest,52000,'Keep the pre-run best for the results comparison');
  assert.equal(finished.records.sprintBestMs,45000);
  assert.equal(finished.lastRun.pieces,1);
  assert.deepEqual(finished.records.sprintSplitsMs.slice(-2),[45000,45000]);
  tap('KeyR');
  assert.equal(ctrl.engine.phase,'playing','Results restart instantly');
  advance(4);
  assert.equal(useTris.getState().split,null);
  assert.equal(useTris.getState().previousBest,null);
  assert.equal(useTris.getState().postedResult,null);
  assert.equal(finished.records.sprintSplitsMs.length,40,'Restart preserves the best splits');
  ctrl.quit(); advance(60);
  const quitPaints = paints; advance(120);
  assert.equal(paints, quitPaints, 'Quit must return to an idle board');
  ctrl.destroy(); assert.equal(frames.size, 0);
  assert.equal(windowEvents.size + documentEvents.size, 0);
  console.log('Passed: rendering lifecycle, stable previews, hidden-tab recovery, line-clear feedback and cleanup.');
} finally { rmSync(out, { recursive: true, force: true }); }
