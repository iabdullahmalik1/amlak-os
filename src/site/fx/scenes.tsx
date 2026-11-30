import * as React from "react";
import { momentumScene, particleScene, tunnelScene } from "./three-scenes";

/* React hosts for the WebGL scenes. Three.js loads only when a scene first comes near the screen. */

type S = { setProgress: (p: number) => void; dispose: () => void };

function useScene(make: (c: HTMLCanvasElement, host: HTMLElement) => S, progress = 0) {
  const host = React.useRef<HTMLDivElement>(null);
  const cv = React.useRef<HTMLCanvasElement>(null);
  const s = React.useRef<S | null>(null);
  React.useEffect(() => {
    let ok = true;
    try { s.current = make(cv.current!, host.current!); } catch { ok = false; }
    if (!ok && host.current) host.current.dataset.fallback = "1";
    return () => s.current?.dispose();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { s.current?.setProgress(progress); }, [progress]);
  return { host, cv };
}

export function ParticleCanvas({ progress }: { progress: number }) {
  const { host, cv } = useScene((c, h) => particleScene(c, h), progress);
  return <div ref={host} className="absolute inset-0"><canvas ref={cv} className="size-full" /></div>;
}

export function TunnelCanvas({ progress, images }: { progress: number; images: string[] }) {
  const { host, cv } = useScene((c, h) => tunnelScene(c, h, images), progress);
  return <div ref={host} className="absolute inset-0"><canvas ref={cv} className="size-full" /></div>;
}

export function MomentumCanvas() {
  const { host, cv } = useScene((c, h) => momentumScene(c, h));
  return <div ref={host} className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_45%,#0b2a21,#020d0a)]"><canvas ref={cv} className="size-full" /></div>;
}
