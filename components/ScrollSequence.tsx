"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface ScrollSequenceProps {
  frameCount: number; // e.g., 90
  framePath: (index: number) => string; // e.g., (i) => `/frames/frame_${String(i + 1).padStart(4, "0")}.webp`
  children: React.ReactNode; // Six overlay headlines, absolutely positioned in the pinned stage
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

    const images: (HTMLImageElement | undefined)[] = new Array(frameCount);
    const loaded: boolean[] = new Array(frameCount).fill(false);
    const playhead = { frame: 0 };
    let lastDrawn = -1;

    // Draw the nearest LOADED frame to the requested index, so scrubbing
    // never blanks the canvas while frames are still arriving.
    const render = (index: number, force = false) => {
      const clamped = Math.max(0, Math.min(frameCount - 1, index));
      let best = -1;
      for (let d = 0; d < frameCount; d++) {
        const lo = clamped - d;
        const hi = clamped + d;
        if (lo >= 0 && loaded[lo]) {
          best = lo;
          break;
        }
        if (hi < frameCount && loaded[hi]) {
          best = hi;
          break;
        }
      }
      if (best < 0) return;
      if (!force && best === lastDrawn) return;
      const img = images[best];
      if (!img || !img.complete || img.naturalWidth === 0) return;

      lastDrawn = best;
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

    // Loading: frame 0 first (drawn on its own load), then coarse every
    // 8th frame, then fill the rest in batches of 8 concurrent.
    const queue: number[] = [];
    for (let i = 8; i < frameCount; i += 8) queue.push(i);
    for (let i = 1; i < frameCount; i++) {
      if (i % 8 !== 0) queue.push(i);
    }
    let inFlight = 0;
    const pump = () => {
      while (inFlight < 8 && queue.length > 0) {
        const i = queue.shift() as number;
        inFlight++;
        const img = new Image();
        images[i] = img;
        img.onload = () => {
          loaded[i] = true;
          inFlight--;
          pump();
        };
        img.onerror = () => {
          inFlight--;
          pump();
        };
        img.src = framePath(i);
      }
    };

    const first = new Image();
    images[0] = first;
    first.onload = () => {
      loaded[0] = true;
      sizeCanvas();
      render(0, true);
      pump();
    };
    first.onerror = () => pump();
    first.src = framePath(0);

    sizeCanvas();
    window.addEventListener("resize", sizeCanvas);
    if (document.fonts) {
      document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
    }

    const gsapCtx = gsap.context(() => {
      const overlays = gsap.utils.toArray<HTMLElement>(
        ".seq-overlay",
        container
      );
      // Only the hero overlay is visible at load; the rest fade in on the timeline.
      gsap.set(overlays, { autoAlpha: 0 });
      if (overlays[0]) gsap.set(overlays[0], { autoAlpha: 1 });

      // ONE timeline, ONE playhead: the frame tween and every headline
      // tween live here, so a headline lands exactly when its layer lands.
      // Labels sit at the landing frames (progress = frame / 89):
      // base grounded = 0, chocolate visible = 9, marshmallow lands = 39,
      // cap lands = 79, melt = 85, reveal = 89. The 0.2 tail after the
      // frame tween ends is the reveal hold (frame stays 89, headline 6
      // stays fully visible so the CTA can be read and clicked).
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: "+=600%",
          pin: true,
          anticipatePin: 1,
          scrub: 0.5,
          invalidateOnRefresh: true,
        },
      });

      tl.addLabel("base", 0);
      tl.addLabel("choc", 9 / 89);
      tl.addLabel("mallow", 39 / 89);
      tl.addLabel("cap", 79 / 89);
      tl.addLabel("melt", 85 / 89);
      tl.addLabel("reveal", 1);

      tl.to(
        playhead,
        {
          frame: frameCount - 1,
          duration: 1,
          ease: "none",
          snap: { frame: 1 },
          onUpdate: () => render(Math.round(playhead.frame)),
        },
        0
      );

      // Headline cross-fades: each headline fades in just before its label,
      // is at full opacity exactly on the label, holds, then cross-fades
      // into the next one — never a dead gap, never two at full opacity.
      // Only transform + opacity/autoAlpha are animated, never layout.
      const fadeIn = (el: HTMLElement, at: string, dur: number) =>
        tl.fromTo(
          el,
          { autoAlpha: 0, y: 24 },
          { autoAlpha: 1, y: 0, duration: dur },
          at
        );
      const fadeOut = (el: HTMLElement, at: string, dur: number) =>
        tl.to(el, { autoAlpha: 0, y: -14, duration: dur }, at);

      if (overlays[0]) fadeOut(overlays[0], "choc-=0.03", 0.03);
      if (overlays[1]) {
        fadeIn(overlays[1], "choc-=0.03", 0.03);
        fadeOut(overlays[1], "mallow-=0.03", 0.03);
      }
      if (overlays[2]) {
        fadeIn(overlays[2], "mallow-=0.03", 0.03);
        fadeOut(overlays[2], "cap-=0.03", 0.03);
      }
      if (overlays[3]) {
        fadeIn(overlays[3], "cap-=0.03", 0.03);
        fadeOut(overlays[3], "melt-=0.03", 0.03);
      }
      if (overlays[4]) {
        fadeIn(overlays[4], "melt-=0.03", 0.03);
        fadeOut(overlays[4], "reveal-=0.015", 0.015);
      }
      if (overlays[5]) fadeIn(overlays[5], "reveal-=0.015", 0.015);

      // Reveal hold: frame stays at 89 while headline 6 holds fully visible.
      tl.to({}, { duration: 0.2 }, 1);

      // Slow product scale keeps the static holds alive (the frame barely
      // changes during a hold, but the product breathes and the text moves).
      gsap.to(canvas, {
        scale: 1.05,
        transformOrigin: "50% 55%",
        ease: "none",
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: "+=600%",
          scrub: 0.5,
          invalidateOnRefresh: true,
        },
      });
    }, container);

    return () => {
      window.removeEventListener("resize", sizeCanvas);
      gsapCtx.revert();
    };
  }, [frameCount, framePath]);

  return (
    <div ref={containerRef} id="craft" className="seq-runway relative w-full">
      {/* One pinned 100svh stage: canvas + all six headline overlays share
          the frame. Text never scrolls, so it can never cross the product. */}
      <div className="seq-stage">
        <canvas ref={canvasRef} className="seq-canvas scrub-canvas" />
        {children}
      </div>
    </div>
  );
}
