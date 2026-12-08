"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface ScrollSequenceProps {
  frameCount: number; // e.g., 90
  framePath: (index: number) => string; // e.g., (i) => `/frames/frame_${String(i + 1).padStart(4, "0")}.webp`
  children: React.ReactNode; // Your normal scrolling story sections
}

export default function ScrollSequence({
  frameCount,
  framePath,
  children,
}: ScrollSequenceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const images: HTMLImageElement[] = [];
    const playhead = { frame: 0 };
    let lastDrawn = -1;

    const render = (index: number, force = false) => {
      const clamped = Math.max(0, Math.min(frameCount - 1, index));
      if (!force && clamped === lastDrawn) return;
      const img = images[clamped];
      if (!img || !img.complete || img.naturalWidth === 0) return;

      lastDrawn = clamped;
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);

      // object-contain math so the product is never cropped on 390px mobile
      const scale = Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const offsetX = (cw - drawW) / 2;
      const offsetY = (ch - drawH) / 2;

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    };

    const sizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      render(Math.round(playhead.frame), true);
    };

    // Preload all frames
    for (let i = 0; i < frameCount; i++) {
      const img = new Image();
      img.src = framePath(i);
      if (i === 0) {
        img.onload = () => {
          sizeCanvas();
          render(0, true);
        };
      }
      images.push(img);
    }

    sizeCanvas();
    window.addEventListener("resize", sizeCanvas);

    const gsapCtx = gsap.context(() => {
      gsap.to(playhead, {
        frame: frameCount - 1,
        snap: "frame",
        ease: "none",
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.5, // smooth catch-up without locking the page
          invalidateOnRefresh: true,
        },
        onUpdate: () => render(Math.round(playhead.frame)),
      });
    }, container);

    return () => {
      window.removeEventListener("resize", sizeCanvas);
      gsapCtx.revert();
    };
  }, [frameCount, framePath]);

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Sticky full-viewport product stage (uses 100svh for zero mobile jump) */}
      <div className="sticky top-0 h-[100svh] w-full pointer-events-none flex items-center justify-center z-0">
        <canvas
          ref={canvasRef}
          className="w-full h-full max-w-[900px] max-h-[85svh]"
        />
      </div>

      {/* Normal scrolling content sections layered cleanly over the sticky stage */}
      <div className="relative z-10 -mt-[100svh]">{children}</div>
    </div>
  );
}
