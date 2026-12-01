"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";

// Video player with a moving per-student watermark, no download/PiP, no right-click.
// Fullscreen is done on the wrapper so the watermark stays visible.
export default function ProtectedVideo({
  src,
  label,
  onExpired,
}: {
  src: string;
  label: string;
  onExpired?: () => Promise<string | null>;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [pos, setPos] = useState({ top: 10, left: 10 });
  const [cur, setCur] = useState(src);
  const resume = useRef<{ t: number; play: boolean } | null>(null);

  useEffect(() => { setCur(src); }, [src]);

  useEffect(() => {
    const move = () => setPos({ top: 8 + Math.random() * 72, left: 4 + Math.random() * 55 });
    move();
    const t = setInterval(move, 4000);
    return () => clearInterval(t);
  }, []);

  async function handleError() {
    const v = vid.current;
    if (!v || !onExpired) return;
    resume.current = { t: v.currentTime, play: !v.paused };
    const fresh = await onExpired();
    if (fresh) setCur(fresh);
  }

  function restore() {
    const v = vid.current;
    const r = resume.current;
    if (v && r) {
      v.currentTime = r.t;
      if (r.play) v.play().catch(() => {});
      resume.current = null;
    }
  }

  function fullscreen() {
    const w: any = wrap.current;
    if (!w) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (w.requestFullscreen) w.requestFullscreen();
    else if (w.webkitRequestFullscreen) w.webkitRequestFullscreen();
  }

  const mark: CSSProperties = {
    position: "absolute",
    top: pos.top + "%",
    left: pos.left + "%",
    transition: "top 2s linear, left 2s linear",
    color: "rgba(255,255,255,0.55)",
    textShadow: "0 0 3px rgba(0,0,0,0.9)",
    fontSize: "clamp(11px, 1.8vw, 18px)",
    fontWeight: 700,
    pointerEvents: "none",
    userSelect: "none",
    direction: "ltr",
    whiteSpace: "nowrap",
    zIndex: 5,
  };

  return (
    <div
      ref={wrap}
      className="relative w-full mt-2 bg-black rounded-lg overflow-hidden"
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        ref={vid}
        src={cur}
        controls
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        playsInline
        preload="metadata"
        onError={handleError}
        onLoadedMetadata={restore}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full bg-black"
      />
      <div style={mark}>{label}</div>
      <button
        type="button"
        onClick={fullscreen}
        className="absolute top-2 right-2 z-10 text-xs bg-black/60 text-white rounded px-2 py-1"
      >
        تكبير الفيديو
      </button>
    </div>
  );
}
