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
const PROD_W = PROD_X1 - PROD_X0; // 0.74 — product width as a fraction of the frame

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
    // the cross-fade crossover (frame 24 / 48 / 81) — the moment the
    // incoming beat becomes the dominant one — so the step always matches
    // the headline you are reading, in either scroll direction. Driven
    // from the SAME playhead frame as the headline thresholds (never a
    // separate progress measure), so it can never lag one beat behind.
    const STEP_LABELS: [number, string, string][] = [
      [0, "01", "HONEY GRAHAM"],
      [24, "02", "BELGIAN DARK"],
      [48, "03", "MARSHMALLOW"],
      [81, "04", "THE STACK"],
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

      // ZOOMED BASE LAYER — the video is the base layer, full-bleed and
      // zoomed in, not a postage stamp in a rectangle. Scale so the
      // COOKIE (product) is a target fraction of the stage width, then
      // anchor the product centre at (tx, ty). Desktop puts the product
      // right of centre (tx 0.75) so the words have a clear column on
      // the left; mobile centres it (tx 0.5) and lets it bleed off the
      // sides (a close-up). Desktop ty is raised until the frame's
      // bottom edge (the lit floor) clears the stage, so it can never
      // draw a hard horizontal line; mobile keeps the product centred
      // and relies on the blend below.
      const targetProdW = isDesktop ? 0.68 : 1.02;
      const scale = (targetProdW * cw) / (PROD_W * img.naturalWidth);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const tx = isDesktop ? 0.75 : 0.5;
      const minTy = 1 - 0.4 * (drawH / ch) + 0.01;
      const ty = isDesktop ? Math.max(0.67, minTy) : 0.5;
      const offsetX = tx * cw - PROD_XC * drawW;
      const offsetY = ty * ch - PROD_YC * drawH;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      // BLEND — elliptical fade centred on the product, opaque over the
      // cookie, dissolving to transparent at the image edges, so the
      // video melts into the #161616 page and there is NO visible
      // square. Computed from the same draw rect as the image, so it
      // can never drift from the video. (The old CSS radial mask on the
      // canvas is removed — this is the blend now.)
      const cx = offsetX + PROD_XC * drawW;
      const cy = offsetY + PROD_YC * drawH;
      const rx = 0.56 * drawW;
      const ry = 0.62 * drawH;
      ctx.save();
      ctx.globalCompositeOperation = "destination-in";
      ctx.translate(cx, cy);
      ctx.scale(rx, ry);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(0.8, "rgba(0,0,0,1)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();

      // BOTTOM EDGE — the cookie itself ends at ~0.87 of the frame
      // height in every frame (measured); below that is only the lit
      // floor. Fade that floor strip to transparent so the image's
      // bottom edge can never draw a hard horizontal line (on mobile
      // the bottom edge is on-screen). The fade starts just below the
      // cookie (0.88), so the cookie is never touched, and it leaves
      // the top — and the chocolate stream pouring in from it — alone.
      const fadeStartY = offsetY + 0.88 * drawH;
      const fadeEndY = offsetY + drawH;
      ctx.save();
      ctx.globalCompositeOperation = "destination-in";
      const bg = ctx.createLinearGradient(0, fadeStartY, 0, fadeEndY);
      bg.addColorStop(0, "rgba(0,0,0,1)");
      bg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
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
      // frame N ≈ (N-1)/10 s; pixel-measured from the extracted frames):
      //   Beat 1 graham base:      frames 1–10 alone, chocolate starts ~11
      //   Beat 2 chocolate pour:   frames ~11–40 pouring/spreading
      //   Beat 3 marshmallow:      enters ~43, lands ~47, toasts to ~76
      //   Beat 4 cap + finished:   cap enters ~77, descends 78–82,
      //                            CONTACTS frame 83 (progress 0.828),
      //                            settles 84–92, finished holds 93–100
      // The windows below put each headline on screen while its layer is
      // the active one: beat 2 covers the pour, beat 3 covers the toast,
      // beat 4 lands exactly at cap contact and locks as it settles.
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
            // Progress bar: driven DIRECTLY by the master timeline
            // playhead (0 -> 1 across the track) — never by page scroll.
            // tl.progress() is the same playhead the frames and beats
            // use, so the bar, the step counter and the cookie can never
            // disagree about where you are in the track.
            if (progressRef.current) {
              progressRef.current.style.transform = `scaleX(${tl.progress()})`;
            }
          },
        },
        0
      );

      // TRUE CROSS-FADE at every handover: the outgoing fade-out and the
      // incoming fade-in run on the SAME 0.03 window (both start at
      // B-0.03, both end at B), so at every instant at least one beat
      // has meaningful opacity — there is NO progress value where all
      // four beats are below ~0.3. The ramps cross at 0.5 midway, so the
      // floor of max-opacity is 0.5, never a blank beat. Abutting the
      // timings is NOT enough (the incoming ramp still starts at ~0).
      // At settled stops exactly one beat is dominant — the overlap is
      // only 0.03 of progress, never two full-opacity headlines. Only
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

      // Handover boundaries: 1→2 at 0.25, 2→3 at 0.50, 3→4 at 0.828
      // (cap contact, frame 83). At each boundary the outgoing fades out
      // and the incoming fades in on the SAME [B-0.03, B] window — a true
      // cross-fade, never an abutting swap.
      // Beat 1 (0.00–0.25): visible on load, cross-fades out [0.22, 0.25].
      if (overlays[0]) fadeOut(overlays[0], 0.22, 0.03);
      // Beat 2 (0.25–0.50): cross-fades in [0.22, 0.25] as the chocolate
      // pours, cross-fades out [0.47, 0.50].
      if (overlays[1]) {
        fadeIn(overlays[1], 0.22, 0.03);
        fadeOut(overlays[1], 0.47, 0.03);
      }
      // Beat 3 (0.50–0.828): cross-fades in [0.47, 0.50] as the
      // marshmallow toasts, cross-fades out [0.798, 0.828] as the cap
      // makes its final approach.
      if (overlays[2]) {
        fadeIn(overlays[2], 0.47, 0.03);
        fadeOut(overlays[2], 0.798, 0.03);
      }
      // Beat 4 (0.828–1.00): cross-fades in [0.798, 0.828] and reaches
      // full opacity exactly at cap contact (frame 83, progress 0.828),
      // then locks as the stack settles. The CTA lives inside this beat
      // and stays locked at the end of the track.
      if (overlays[3]) fadeIn(overlays[3], 0.798, 0.03);

      // Beat 2's accent pill fills with the scroll across its window
      // (0.25–0.47, while beat 2 is fully visible), so the pill visibly
      // reacts to the thumb too.
      const pillFill = container.querySelector<HTMLElement>(".beat-pill-fill");
      if (pillFill) {
        tl.fromTo(
          pillFill,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.22, ease: "none" },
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
