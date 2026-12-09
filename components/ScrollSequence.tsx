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
    // the MIDPOINT of each headline's fade-in (label frame minus half the
    // fade duration), i.e. when the incoming headline becomes the dominant
    // visible one — so the step always matches the headline you are reading,
    // in either scroll direction. Flipping at the label itself made the step
    // lag one beat behind: the headline is already near full opacity during
    // its fade-in, before the label frame is reached.
    const STEP_LABELS: [number, string, string][] = [
      [0, "01", "THE BASE"],
      [8, "02", "CHOCOLATE"],
      [30, "03", "MARSHMALLOW"],
      [68, "04", "CAP"],
      [84, "05", "MELT"],
      [88, "06", "REVEAL"],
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

      // object-contain math so the product is never cropped on 390px mobile
      const scale = Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const offsetX = (cw - drawW) / 2;
      // Product-centring bias: the product sits in the LOWER part of the
      // 1080x608 frame (base centre ~0.744 of frame height, finished stack
      // ~0.568), so centring the FRAME puts the product low. Desktop shifts
      // the draw up so the sequence midpoint (frac 0.656) sits at the stage
      // centre (unchanged). Mobile shifts it up further so the product sits
      // in the UPPER part of the stage — the canvas now spans the stage and
      // the headline overlays its lower area, so the product must not sit
      // at the stage centre. Clamped so a short/wide canvas never crops
      // the frame top. Measured from frame bboxes.
      const offsetY =
        (ch - drawH) / 2 +
        (isDesktop
          ? (0.5 - 0.656) * drawH
          : -Math.min(0.18 * ch, (ch - drawH) / 2));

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
      // Only the hero overlay is visible at load; the rest fade in on the timeline.
      gsap.set(overlays, { autoAlpha: 0 });
      if (overlays[0]) gsap.set(overlays[0], { autoAlpha: 1 });

      // ONE timeline, ONE playhead: the frame tween and every headline
      // tween live here, so a headline lands exactly when its layer lands.
      // Labels sit at the CONTACT frames (progress = frame / 89) — the
      // moment the descending layer first touches the one below, measured
      // from the gap closing in the frames themselves — NOT at the settle
      // frames where the top edge stops moving. The user perceives the
      // landing at contact. Mallow contact = frame 30, cap contact = frame
      // 66; the labels sit 1 frame (mallow) / 3 frames (cap) LATER than
      // contact (31 / 69) so each headline reaches full opacity within
      // ~50px of its layer's first contact — the live check showed the
      // contact-labelled headlines running ~50px (mallow) and ~150–200px
      // (cap) EARLY. Base grounded = 0, chocolate visible = 9, melt = 85,
      // reveal = 89. The 0.2 tail after the frame tween ends is the reveal
      // hold (frame stays 89, headline 6 stays fully visible so the CTA
      // can be read and clicked).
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
      tl.addLabel("mallow", 31 / 89);
      tl.addLabel("cap", 69 / 89);
      tl.addLabel("melt", 85 / 89);
      tl.addLabel("reveal", 1);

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

      // SEQUENTIAL swap, zero overlap, in the exact same slot: the
      // outgoing headline fades to 0 (0.02) and the incoming starts fading
      // in the instant the fade-out ends — never two legible headlines at
      // once. The fade-in is deliberately SHORT (0.02 = 100px of scroll)
      // so the incoming reaches visible opacity within ~50px of the
      // handover: the previous 0.035 fade-in left a blank beat at the
      // first and last swaps (hero fully out, next still near 0 opacity).
      // Each fade-in ENDS exactly on its label, so the headline is at full
      // opacity the moment its layer lands. The previous round's soft
      // cross-dissolve (fade-in starting before the fade-out ended) put
      // two headlines on screen at once on 3 of 5 swaps — live-verified
      // regression — so there is no overlap here, by design. Only transform
      // + opacity / autoAlpha are animated, never layout.
      // MOTION: on mobile the headlines MOVE, not just fade — each entrance
      // slides up ~36px and scales 0.95→1, each exit slides up slightly
      // and shrinks, so the text moves with the scroll as its layer lands.
      // Desktop keeps its existing motion (small 16px rise on entrance,
      // pure opacity on exit) — verified clean, untouched. The motion is
      // picked once at timeline build from the viewport width.
      const isMobile = !isDesktop;
      const fadeIn = (el: HTMLElement, at: string, dur: number) =>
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
      const fadeOut = (el: HTMLElement, at: string, dur: number) =>
        tl.to(
          el,
          isMobile
            ? { autoAlpha: 0, y: -16, scale: 0.98, duration: dur }
            : { autoAlpha: 0, duration: dur },
          at
        );

      // Fade-out ends exactly where the next fade-in starts:
      // fadeOut at label-0.04 (dur 0.02) ends at label-0.02 = fadeIn start.
      if (overlays[0]) fadeOut(overlays[0], "choc-=0.04", 0.02);
      if (overlays[1]) {
        fadeIn(overlays[1], "choc-=0.02", 0.02);
        fadeOut(overlays[1], "mallow-=0.04", 0.02);
      }
      if (overlays[2]) {
        fadeIn(overlays[2], "mallow-=0.02", 0.02);
        fadeOut(overlays[2], "cap-=0.04", 0.02);
      }
      if (overlays[3]) {
        fadeIn(overlays[3], "cap-=0.02", 0.02);
        fadeOut(overlays[3], "melt-=0.04", 0.02);
      }
      if (overlays[4]) {
        fadeIn(overlays[4], "melt-=0.02", 0.02);
        fadeOut(overlays[4], "reveal-=0.04", 0.02);
      }
      if (overlays[5]) fadeIn(overlays[5], "reveal-=0.02", 0.02);

      // Reveal hold: frame stays at 89 while headline 6 holds fully visible.
      tl.to({}, { duration: 0.2 }, 1);

      // Slow product scale keeps the static holds alive (the frame barely
      // changes during a hold, but the product breathes and the text moves).
      // Origin at the stage centre, where the product now sits.
      gsap.to(canvas, {
        scale: 1.06,
        transformOrigin: "50% 50%",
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
        {/* Single step indicator for the whole stage — its text is driven
            by the frame playhead (see updateStep), never two labels. */}
        <span className="seq-step" aria-hidden="true">
          <b ref={stepNumRef}>01</b> / 06 —{" "}
          <span ref={stepNameRef}>THE BASE</span>
        </span>
        {children}
      </div>
    </div>
  );
}
