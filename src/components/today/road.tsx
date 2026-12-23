import { useEffect, useMemo, useRef, useState } from "react";
import type { Road as Engine, RoadParts } from "@/lib/road/engine";
import { painter } from "@/lib/road/paint";
import { roadView, skyOf } from "@/lib/road/view";
import { useToday } from "./today-context";

type Refs = { [K in keyof RoadParts]: { current: HTMLElement | null } };

const lettering = () => getComputedStyle(document.documentElement).getPropertyValue("--font-overpass").trim() || "sans-serif";

/**
 * The road under the controls. A still picture with the hour painted on it shows at once; the living 3D road fades in over it.
 * If 3D is missing or lost, the still picture stays and keeps following the hour.
 */
export function Road({ stage, bar, kit, clock }: Refs) {
  const { view } = useToday();
  const hour = useMemo(() => roadView(view), [view]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const poster = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const latest = useRef(hour);
  const [live, setLive] = useState(false);
  const [fontReady, setFontReady] = useState(false);
  const [size, setSize] = useState("");

  function parts(): RoadParts | null {
    if (!stage.current || !bar.current || !kit.current || !clock.current) return null;
    return { stage: stage.current, bar: bar.current, kit: kit.current, clock: clock.current };
  }

  // The canvases live outside React, so new hours are pushed to them.
  useEffect(() => {
    latest.current = hour;
    engine.current?.set(hour);
  }, [hour]);

  useEffect(() => {
    const p = parts();
    if (live || !fontReady || !poster.current || !p) return;
    const { clientWidth: W, clientHeight: H } = p.stage;
    painter(p, lettering(), () => ({ v: hour, small: W < 760, W, H, dpr: Math.min(devicePixelRatio || 1, 2), snow: hour.snow })).drawPaint(poster.current);
  }, [hour, live, fontReady, size]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize(`${el.clientWidth}x${el.clientHeight}`));
    observer.observe(el);
    return () => observer.disconnect();
  }, [stage]);

  useEffect(() => {
    let gone = false;
    const el = canvas.current;
    const stop = () => {
      engine.current?.destroy();
      engine.current = null;
      setLive(false);
    };
    async function start() {
      await document.fonts.load(`900 200px ${lettering()}`).catch(() => []);
      if (gone) return;
      setFontReady(true);
      const { createRoad } = await import("@/lib/road/engine");
      const p = parts();
      if (gone || !el || !p) return;
      engine.current = createRoad({ canvas: el, parts: p, first: latest.current, font: lettering(), onLive: () => setLive(true), onFail: stop });
    }
    start().catch(stop);
    el?.addEventListener("webglcontextlost", stop);
    return () => {
      gone = true;
      el?.removeEventListener("webglcontextlost", stop);
      engine.current?.destroy();
      engine.current = null;
    };
  }, []);

  return (
    <div className="road-ground" data-live={live || undefined} data-sky={skyOf(hour)} aria-hidden="true">
      <canvas ref={poster} className="road-poster" />
      <canvas ref={canvas} className="road-canvas" />
    </div>
  );
}
