import { useEffect, useRef, useState } from "react";
import { painter } from "@/lib/road/paint";
import type { RoadParts } from "@/lib/road/engine";
import { stillOf, type RoadView, type Still } from "@/lib/road/view";

type Scene = { name: string; ground: HTMLImageElement; paint: HTMLImageElement; tar: HTMLImageElement | null; dim: boolean };

const scenes = new Map<string, Promise<Scene>>();

async function photo(file: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = `/road/still/${file}.webp`;
  await image.decode();
  return image;
}

function loadScene(still: Still, size: "phone" | "wide"): Promise<Scene> {
  const name = `${still}-${size}`;
  const known = scenes.get(name);
  if (known) return known;
  const loading = Promise.all([photo(`${name}-ground`), photo(`${name}-paint`), still.startsWith("snow") ? photo(`${name}-tar`) : null])
    .then(([ground, paint, tar]) => ({ name, ground, paint, tar, dim: /night|rain|snow/.test(still) }));
  loading.catch(() => scenes.delete(name)); // try again next time
  scenes.set(name, loading);
  return loading;
}

/** The simple road: a photograph of the 3D one in this hour's light, with the lettering painted on it. */
export function StillRoad({ hour, parts, font, live }: { hour: RoadView; parts: () => RoadParts | null; font: string | null; live: boolean }) {
  const lettering = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ W: 0, H: 0 });
  const [shown, setShown] = useState<Scene[]>([]); // the last one stays under the new one while it fades in
  const { W, H } = size;
  const still = stillOf(hour);
  const scene = shown.at(-1);

  useEffect(() => {
    const el = lettering.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ W: el.clientWidth, H: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (live || !W) return;
    let passed = false;
    loadScene(still, W < 760 ? "phone" : "wide").then(
      (next) => { if (!passed) setShown((before) => [...before.filter((s) => s.name !== next.name), next].slice(-2)); },
      () => {}, // offline: the plain road and lettering stay
    );
    return () => { passed = true; };
  }, [still, live, W < 760, W > 0]);

  useEffect(() => {
    const p = parts();
    if (live || !font || !lettering.current || !p || !W) return;
    painter(p, font, () => ({ v: hour, small: W < 760, W, H, dpr: Math.min(devicePixelRatio || 1, 2), snow: hour.snow })).drawPaint(lettering.current, scene);
  }, [hour, live, font, W, H, scene]);

  return (
    <>
      {shown.map((s) => <img key={s.name} src={s.ground.src} alt="" className="road-still" />)}
      <canvas ref={lettering} className="road-poster" />
    </>
  );
}
