import * as React from "react";
import { CLIPS, type ClipKey } from "@/os/videos";
import { cn } from "@/lib/utils";

const BASE = import.meta.env.BASE_URL;

/**
 * A looping background clip. The Pexels source is tried first and the locally rendered clip second, so the page
 * always moves. Plays only while on screen, which keeps phones cool and data use low.
 */
export const Video = React.forwardRef<HTMLVideoElement, { clip: ClipKey; className?: string; autoPlay?: boolean; muted?: boolean; loop?: boolean; onClick?: () => void; controls?: boolean; lazy?: boolean; style?: React.CSSProperties }>(
  function Video({ clip, className, autoPlay = true, muted = true, loop = true, onClick, controls, lazy = true, style }, outer) {
    const c = CLIPS[clip];
    const ref = React.useRef<HTMLVideoElement>(null);
    React.useImperativeHandle(outer, () => ref.current as HTMLVideoElement);
    const [near, setNear] = React.useState(!lazy);
    React.useEffect(() => {
      const v = ref.current;
      if (!v) return;
      const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { setNear(true); if (autoPlay) v.play().catch(() => {}); }
        else if (!v.paused) v.pause();
      }, { rootMargin: "200px" });
      io.observe(v);
      return () => io.disconnect();
    }, [autoPlay]);
    return (
      <video ref={ref} key={clip} poster={c.poster} muted={muted} loop={loop} playsInline autoPlay={autoPlay && near} preload={near ? "auto" : "none"} onClick={onClick} controls={controls}
        className={cn("bg-cover bg-center object-cover", className)} style={{ backgroundImage: `url(${BASE}video/${c.local}.jpg)`, ...style }} aria-label={c.title} title={`${c.title}. Video by ${c.by} on Pexels`}>
        {near && <source src={c.src} type="video/mp4" />}
        {near && <source src={`${BASE}video/${c.local}.mp4`} type="video/mp4" />}
      </video>
    );
  },
);

export const clipUrl = (k: ClipKey) => CLIPS[k].src;
export const clipLocal = (k: ClipKey) => `${BASE}video/${CLIPS[k].local}.mp4`;
export const clipPoster = (k: ClipKey) => CLIPS[k].poster;
