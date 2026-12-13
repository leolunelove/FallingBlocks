import { useTris } from "@/lib/game/store";

// Return Space to the primary action without taking it away from focused controls.
export function restoreOverlayFocus(previous: HTMLElement | null) {
  const { phase, overlay } = useTris.getState();
  if (overlay) return;
  const target = phase === "playing" ? document.querySelector<HTMLCanvasElement>("canvas.playfield")
    : phase === "ready" ? document.querySelector<HTMLButtonElement>(".play-button")
    : phase === "over" && !previous?.isConnected ? document.querySelector<HTMLElement>(".finish-screen")
    : previous;
  if (target?.isConnected) target.focus({ preventScroll: true });
}
