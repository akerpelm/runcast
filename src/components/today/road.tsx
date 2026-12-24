import { useEffect, useMemo, useRef, useState } from "react";
import { canDrawRoad, rememberSlow } from "@/lib/road/can-draw";
import type { Road as Engine, RoadParts } from "@/lib/road/engine";
import { roadView } from "@/lib/road/view";
import { StillRoad } from "./still-road";
import { useToday } from "./today-context";

type Refs = { [K in keyof RoadParts]: { current: HTMLElement | null } };

const lettering = () => getComputedStyle(document.documentElement).getPropertyValue("--font-overpass").trim() || "sans-serif";

/**
 * The road under the controls. A photograph with the hour painted on it shows at once; the living 3D road fades in over it.
 * If 3D is missing, slow or lost, the photograph stays and keeps following the hour.
 */
export function Road({ stage, bar, kit, clock }: Refs) {
  const { view } = useToday();
  const hour = useMemo(() => roadView(view), [view]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const latest = useRef(hour);
  const [live, setLive] = useState(false);
  const [font, setFont] = useState<string | null>(null);

  function parts(): RoadParts | null {
    if (!stage.current || !bar.current || !kit.current || !clock.current) return null;
    return { stage: stage.current, bar: bar.current, kit: kit.current, clock: clock.current };
  }

  // The canvas lives outside React, so new hours are pushed to it.
  useEffect(() => {
    latest.current = hour;
    engine.current?.set(hour);
  }, [hour]);

  useEffect(() => {
    let gone = false;
    const el = canvas.current;
    const stop = () => {
      engine.current?.destroy();
      engine.current = null;
      setLive(false);
    };
    const giveUp = () => {
      rememberSlow(Date.now());
      stop();
    };
    async function start() {
      await document.fonts.load(`900 200px ${lettering()}`).catch(() => []);
      if (gone) return;
      setFont(lettering());
      if (!canDrawRoad(Date.now())) return;
      const { createRoad } = await import("@/lib/road/engine");
      const p = parts();
      if (gone || !el || !p) return;
      engine.current = createRoad({ canvas: el, parts: p, first: latest.current, font: lettering(), onLive: () => setLive(true), onFail: stop, onSlow: giveUp });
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
    <div className="road-ground" data-live={live || undefined} data-snow={hour.snow || undefined} aria-hidden="true">
      <StillRoad hour={hour} parts={parts} font={font} live={live} />
      <canvas ref={canvas} className="road-canvas" />
    </div>
  );
}
