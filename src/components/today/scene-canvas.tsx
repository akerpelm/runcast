import { useEffect, useRef, useState, type ReactNode } from "react";
import type { SceneRenderer } from "@/lib/scene/gl";

type Props<T> = {
  create: (canvas: HTMLCanvasElement) => SceneRenderer<T>;
  /** Builds the renderer's target from the canvas and the hour track it must line up with. */
  target: (canvas: DOMRect, track: DOMRect) => T;
  trackRef: { current: HTMLElement | null };
  fallback: ReactNode;
};

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Hosts a WebGL scene. If WebGL2 is missing or lost, the flat fallback stays up. */
export function SceneCanvas<T>({ create, target, trackRef, fallback }: Props<T>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SceneRenderer<T> | null>(null);
  const latest = useRef(target);
  const [state, setState] = useState<"waiting" | "on" | "off">("waiting");

  // Push the newest data into the renderer after each render.
  useEffect(() => {
    latest.current = target;
    push(!calm());
  });

  function push(animate: boolean) {
    if (!canvas.current || !trackRef.current || !scene.current) return;
    scene.current.set(latest.current(canvas.current.getBoundingClientRect(), trackRef.current.getBoundingClientRect()), animate);
  }

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    try {
      scene.current = create(el);
      push(false);
      setState("on");
    } catch {
      setState("off");
    }
    const onLost = () => setState("off");
    const observer = new ResizeObserver(() => push(false));
    observer.observe(el);
    el.addEventListener("webglcontextlost", onLost);
    return () => {
      observer.disconnect();
      el.removeEventListener("webglcontextlost", onLost);
      scene.current?.destroy();
      scene.current = null;
    };
  }, [create]);

  return (
    <>
      {state !== "on" && fallback}
      <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity motion-reduce:transition-none duration-300 ${state === "on" ? "opacity-100" : "opacity-0"}`} />
    </>
  );
}
