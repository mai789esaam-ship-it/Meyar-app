"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";

// Video player with a moving per-student watermark, no download/PiP, no right-click.
// Fullscreen is done on the wrapper so the watermark stays visible.
// The native fullscreen control is disabled (nofullscreen) and a matching
// button is overlaid where it sits, because fullscreening the <video>
// itself would drop the watermark.
export default function ProtectedVideo({
  src,
  label,
  poster,
  onExpired,
}: {
  src: string;
  label: string;
  poster?: string;
  onExpired?: () => Promise<string | null>;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [pos, setPos] = useState({ top: 10, left: 10 });
  const [cur, setCur] = useState(src);
  const [fake, setFake] = useState(false);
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

  // Fullscreen on the wrapper so the watermark stays visible. If the browser
  // has no element fullscreen (iPhone Safari), fall back to a full-window overlay.
  function fullscreen() {
    const w: any = wrap.current;
    if (!w) return;
    if (fake) { setFake(false); return; }
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (w.requestFullscreen) {
      Promise.resolve(w.requestFullscreen()).catch(() => setFake(true));
    } else if (w.webkitRequestFullscreen) {
      try { w.webkitRequestFullscreen(); } catch { setFake(true); }
    } else {
      setFake(true);
    }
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
      className={fake ? "fixed inset-0 z-50 bg-black flex items-center justify-center" : "relative w-full mt-2 bg-black rounded-lg overflow-hidden"}
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        ref={vid}
        src={cur}
        poster={poster}
        controls
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        playsInline
        preload="metadata"
        onError={handleError}
        onLoadedMetadata={restore}
        onContextMenu={(e) => e.preventDefault()}
        className={fake ? "w-full max-h-screen bg-black" : "w-full bg-black"}
      />
      <div style={mark}>{label}</div>
      <button
        type="button"
        onClick={fullscreen}
        className="absolute top-2 right-2 z-10 text-xs bg-black/60 text-white rounded px-2 py-1"
      >
        {fake ? "إغلاق التكبير" : "تكبير الفيديو"}
      </button>
      <button
        type="button"
        onClick={fullscreen}
        aria-label="ملء الشاشة"
        title="ملء الشاشة"
        className="absolute z-10 flex items-center justify-center text-white"
        style={{ right: 56, bottom: 32, width: 30, height: 32, cursor: "pointer" }}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
          <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
        </svg>
      </button>
    </div>
  );
}



