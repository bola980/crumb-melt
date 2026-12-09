"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface ScrollSequenceProps {
  frameCount: number; // e.g., 100
  framePath: (index: number) => string; // e.g., (i) => `/frames/frame_${String(i + 1).padStart(4, "0")}.webp`
  children: React.ReactNode; // Four overlay beats, absolutely positioned in the sticky stage
}

// Product bounding box inside the 1080x608 frames, measured from the
// extracted frames (bright-pixel bbox). The finished stack spans
// x 0.02–0.76, y 0.27–1.00; its centre sits at x ~0.46, y ~0.60
// (sequence-average product centre). Used to centre the PRODUCT — not
// the frame — in the stage, so the cookie never drifts off-centre.
const PROD_X0 = 0.02;
const PROD_X1 = 0.76;
const PROD_XC = 0.46;
const PROD_YC = 0.6;

export default function ScrollSequence({
  frameCount,
  framePath,
  children,
}: ScrollSequenceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  // Single step indicator (one element, not one per overlay — its text is
  // driven by the frame playhead, so it can never show two labels at once).
  const stepNumRef = useRef<HTMLElement>(null);
  const stepNameRef = useRef<HTMLElement>(null);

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
    let isDesktop = window.innerWidth > 900;

    // Step indicator text, driven by the frame playhead. The step flips at
    // the window boundary (frame 25 / 50 / 75) — the moment the incoming
    // beat starts fading in — so the step always matches the headline you
    // are reading, in either scroll direction. Driven from the SAME
    // playhead frame as the headline thresholds (never a separate
    // progress measure), so it can never lag one beat behind.
    const STEP_LABELS: [number, string, string][] = [
      [0, "01", "HONEY GRAHAM"],
      [25, "02", "BELGIAN DARK"],
      [50, "03", "MARSHMALLOW"],
      [75, "04", "THE STACK"],
    ];
    let currentStep = 0;
    const updateStep = (frame: number) => {
      let s = 0;
      for (let i = 0; i < STEP_LABELS.length; i++) {
        if (frame >= STEP_LABELS[i][0]) s = i;
      }
      if (s !== currentStep) {
        currentStep = s;
        if (stepNumRef.current)
          stepNumRef.current.textContent = STEP_LABELS[s][1];
        if (stepNameRef.current)
          stepNameRef.current.textContent = STEP_LABELS[s][2];
      }
    };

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

      // object-contain scale, then a zoom: desktop keeps contain (the
      // stage is wide), mobile zooms 1.3x so the cookie is big, not a
      // postage stamp. The frame background matches the page background
      // (#161616), so the frame edges are invisible at any scale.
      const zoom = isDesktop ? 1.0 : 1.3;
      const scale =
        Math.min(cw / img.naturalWidth, ch / img.naturalHeight) * zoom;
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;

      // Centre the PRODUCT (not the frame) horizontally. The product
      // sits left-of-centre in the frame (x 0.02–0.76), so centring the
      // frame would push the cookie left. Clamp so the whole product
      // stays inside the canvas with an 8px margin; if the product is
      // wider than the canvas, just centre it and accept a slight crop.
      const centeredX = cw / 2 - PROD_XC * drawW;
      const minX = 8 - PROD_X0 * drawW;
      const maxX = cw - 8 - PROD_X1 * drawW;
      const offsetX =
        minX > maxX
          ? centeredX
          : Math.max(minX, Math.min(maxX, centeredX));

      // Anchor the product's vertical centre (frame y 0.60) at 38%
      // (desktop) / 45% (mobile) of the stage height, so the cookie sits
      // upper-middle and the beat block below it never overlaps it.
      // Mobile is 45% (not 40%) so the frame's top edge — and the
      // chocolate stream that enters from it during the pour — clears
      // the bottom of the two-line beat-2 headline; otherwise the stream
      // crosses the headline text. The finished stack's bottom then
      // lands at ~76% of the stage, leaving the bottom quarter clear
      // for text.
      const targetY = (isDesktop ? 0.38 : 0.45) * ch;
      const offsetY = targetY - PROD_YC * drawH;

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    };

    const sizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      isDesktop = window.innerWidth > 900;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      render(Math.round(playhead.frame), true);
    };

    // Loading: frame 0 first (drawn on its own load), then coarse every
    // 10th frame, then fill the rest in batches of 8 concurrent. All 100
    // frames end up in memory.
    const queue: number[] = [];
    for (let i = 10; i < frameCount; i += 10) queue.push(i);
    for (let i = 1; i < frameCount; i++) {
      if (i % 10 !== 0) queue.push(i);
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
    // Highest fetch priority: frame 0 is the first paint, and the layout
    // also preloads it — the canvas must show the product immediately,
    // not after the batch preload.
    (first as HTMLImageElement & { fetchPriority: string }).fetchPriority =
      "high";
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
      // Only the first beat is visible at load; the rest fade in on the timeline.
      gsap.set(overlays, { autoAlpha: 0 });
      if (overlays[0]) gsap.set(overlays[0], { autoAlpha: 1 });

      // ONE master timeline, ONE playhead: the frame tween, the progress
      // bar and every text beat live here, so a headline lands exactly
      // when its layer lands and the whole UI reacts to every millimetre
      // of finger movement, forward AND backward. The stage is CSS-sticky
      // (not GSAP-pinned): the trigger is the 400svh track, start "top
      // top", end "bottom bottom" — 300svh of scroll drives the timeline
      // 0 -> 1.
      //
      // Beat windows (measured against the video's own pacing — fps=10,
      // frame N ≈ (N-1)/10 s):
      //   Beat 1 graham base:      frames 1–10 alone, chocolate starts ~11
      //   Beat 2 chocolate pour:   frames ~11–40 pouring/spreading
      //   Beat 3 marshmallow:      lands frames 44–47, toasts frames 48–72
      //   Beat 4 cap + finished:   descends frames 73–77, lands 78–84,
      //                            finished stack holds frames 85–100
      // The windows below put each headline on screen while its layer is
      // the active one: beat 2 covers the pour, beat 3 covers the toast,
      // beat 4 arrives as the cap descends and locks as it lands.
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.5,
          invalidateOnRefresh: true,
        },
      });

      tl.to(
        playhead,
        {
          frame: frameCount - 1,
          duration: 1,
          ease: "none",
          snap: { frame: 1 },
          onUpdate: () => {
            const f = Math.round(playhead.frame);
            render(f);
            updateStep(f);
          },
        },
        0
      );

      // Thin live progress bar: scaleX 0 -> 1 across the same timeline.
      if (progressRef.current) {
        tl.fromTo(
          progressRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 1, ease: "none" },
          0
        );
      }

      // SEQUENTIAL beat swaps, zero overlap, in the exact same slot: the
      // outgoing beat fades to 0 (0.02) and the incoming starts fading in
      // the instant the fade-out ends — never two legible headlines at
      // once. Each fade-in is SHORT (0.02 = ~60px of scroll) so the
      // incoming reaches full opacity right at its window start. Only
      // transform + opacity / autoAlpha are animated, never layout.
      // MOTION: the beats MOVE, not just fade — each entrance slides up
      // ~36px on mobile (~16px desktop) and scales 0.95→1, each exit
      // slides up slightly and shrinks, so the text moves with the
      // scroll as its layer lands.
      const isMobile = !isDesktop;
      const fadeIn = (el: HTMLElement, at: number, dur: number) =>
        tl.fromTo(
          el,
          isMobile
            ? { autoAlpha: 0, y: 36, scale: 0.95 }
            : { autoAlpha: 0, y: 16 },
          isMobile
            ? { autoAlpha: 1, y: 0, scale: 1, duration: dur }
            : { autoAlpha: 1, y: 0, duration: dur },
          at
        );
      const fadeOut = (el: HTMLElement, at: number, dur: number) =>
        tl.to(
          el,
          isMobile
            ? { autoAlpha: 0, y: -16, scale: 0.98, duration: dur }
            : { autoAlpha: 0, duration: dur },
          at
        );

      // Beat 1 (0.00–0.22): visible on load, fades up and out before 0.25.
      // The fade-out ENDS exactly where the next fade-in STARTS (0.25),
      // so the handover is back-to-back with no dead gap — a gap leaves
      // a blank beat with no text at all (verified regression).
      if (overlays[0]) fadeOut(overlays[0], 0.23, 0.02);
      // Beat 2 (0.25–0.48): in as the chocolate pours, out before 0.50.
      if (overlays[1]) {
        fadeIn(overlays[1], 0.25, 0.02);
        fadeOut(overlays[1], 0.48, 0.02);
      }
      // Beat 3 (0.50–0.72): in as the marshmallow toasts, out before 0.75.
      if (overlays[2]) {
        fadeIn(overlays[2], 0.5, 0.02);
        fadeOut(overlays[2], 0.73, 0.02);
      }
      // Beat 4 (0.75–1.00): in as the cap descends, locks as it lands.
      if (overlays[3]) fadeIn(overlays[3], 0.75, 0.02);

      // Beat 2's accent pill fills with the scroll across its window
      // (0.25–0.48), so the pill visibly reacts to the thumb too.
      const pillFill = container.querySelector<HTMLElement>(".beat-pill-fill");
      if (pillFill) {
        tl.fromTo(
          pillFill,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.23, ease: "none" },
          0.25
        );
      }
    }, container);

    return () => {
      window.removeEventListener("resize", sizeCanvas);
      gsapCtx.revert();
    };
  }, [frameCount, framePath]);

  return (
    <div ref={containerRef} id="craft" className="seq-runway relative w-full">
      {/* One 400svh track with a single sticky 100svh stage: canvas + all
          four text beats share the frame. Text never scrolls on its own,
          so it can never cross the product. */}
      <div className="seq-stage">
        <canvas ref={canvasRef} className="seq-canvas scrub-canvas" />
        {/* Thin live progress bar, driven by the master timeline. */}
        <div className="seq-progress" aria-hidden="true">
          <div ref={progressRef} className="seq-progress-fill" />
        </div>
        {/* Single step indicator for the whole stage — its text is driven
            by the frame playhead (see updateStep), never two labels. */}
        <span className="seq-step" aria-hidden="true">
          <b ref={stepNumRef}>01</b> / 04 —{" "}
          <span ref={stepNameRef}>HONEY GRAHAM</span>
        </span>
        {children}
      </div>
    </div>
  );
}
