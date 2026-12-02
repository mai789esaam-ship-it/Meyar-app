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
  const [fake, setFake] = useState(false);
  const resume = useRef<{ t: number; play: boolean } | null>(null);

  useEffect(() => { setCur(src); }, [src]);

  useEffect(() => {
    const move = () => setPos({ top: 8 + Math.random() * 72, left: 4 + Math.random() * 55 });
    move();
    const t = setInterval(move, 4000);
    return () => clearInterval(t);
  }, []);

  // Chrome's native fullscreen button puts the <video> itself in fullscreen,
  // which would drop the watermark, and it consumes the click's user activation
  // so we cannot re-fullscreen the wrapper afterwards. Instead intercept clicks
  // in the button's corner (bottom-right of the player) before they reach the
  // native controls and run the wrapper fullscreen, which keeps the watermark.
  useEffect(() => {
    const w = wrap.current;
    if (!w) return;
    const inFsZone = (e: Event) => {
      const v = vid.current;
      if (!v) return false;
      const m = e as MouseEvent;
      const r = v.getBoundingClientRect();
      return m.clientY > r.bottom - 48 && m.clientY <= r.bottom + 4 &&
             m.clientX > r.right - 80 && m.clientX <= r.right + 4;
    };
    const go = (e: Event) => {
      if (inFsZone(e)) { e.preventDefault(); e.stopPropagation(); fullscreen(); }
    };
    const kill = (e: Event) => {
      if (inFsZone(e)) { e.preventDefault(); e.stopPropagation(); }
    };
    w.addEventListener("pointerdown", go, true);
    w.addEventListener("mousedown", kill, true);
    w.addEventListener("click", kill, true);
    return () => {
      w.removeEventListener("pointerdown", go, true);
      w.removeEventListener("mousedown", kill, true);
      w.removeEventListener("click", kill, true);
    };
  }, [fake]);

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
        controls
        controlsList="nodownload noremoteplayback"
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
    </div>
  );
}



