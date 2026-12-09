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

// Product bounding box inside the 1080x608 frames, MEASURED from the
// extracted frames (bright-pixel bbox, luminance threshold 45 — the
// studio backdrop is dark grey RGB 22–26, so a near-zero threshold
// picks up the backdrop and wildly overstates the product). Measured:
//   graham alone (frames 1–10):  x 0.259–0.730, y 0.599–0.914
//   finished stack (frame 100):  x 0.231–0.756, y 0.270–0.997
// The product is 0.47 wide as the graham, 0.525 as the finished stack,
// centred at x ~0.494 — NOT 0.74 wide centred at 0.46 (the old values,
// measured with a threshold that included the backdrop, made the
// cookie render at ~0.65x the intended size on mobile). The scale is
// anchored on the FINISHED stack (the widest product), so the graham
// renders at 0.47/0.525 = 0.90x the target and the stack at 1.0x.
// PROD_X0 is the leftmost the product ever reaches (frame 100), so a
// fade that ends at PROD_X0 can never touch the cookie in any frame.
const PROD_X0 = 0.231;
const PROD_X1 = 0.756;
const PROD_XC = 0.494;
const PROD_YC = 0.6;
const PROD_W = PROD_X1 - PROD_X0; // 0.525 — product width as a fraction of the frame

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

    // Step indicator text, driven by the frame playhead. The step flips
    // at the handover BOUNDARY (frame 10 / 42 / 76 — the frame index
    // where the incoming beat reaches full opacity), so the step always
    // matches the headline you are reading, in either scroll direction.
    // Driven from the SAME playhead frame as the headline thresholds
    // (never a separate progress measure), so it can never lag one beat
    // behind.
    const STEP_LABELS: [number, string, string][] = [
      [0, "01", "HONEY GRAHAM"],
      [10, "02", "BELGIAN DARK"],
      [42, "03", "MARSHMALLOW"],
      [76, "04", "THE STACK"],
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
      // Mobile target 1.20: the graham (0.47 of frame) renders at
      // 0.47/0.525 * 1.20 = 1.07x stage width and the finished stack at
      // 1.20x — the cookie bleeds off both sides in EVERY beat, as
      // asked. (The old 1.02 with the wrong PROD_W rendered the cookie
      // at only ~0.65x.) Desktop stays 0.68: the stack is genuinely
      // 0.68x wide now (it was 0.48x with the wrong constants) and its
      // left edge clears the words column by ~110px at 1440px.
      const targetProdW = isDesktop ? 0.68 : 1.2;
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

      // LEFT EDGE — desktop only in practice: the image's left edge can
      // sit on-screen (desktop, product anchored right of centre), and
      // the radial fade above leaves it at ~0.6 alpha — a straight
      // vertical seam, because the eye reads a hard 1px step even when
      // the video backdrop (RGB ~26) is only 4 levels off the page
      // (#161616). Fade the background strip between the image's left
      // edge and the cookie's left edge to transparent, so the edge
      // dissolves instead of stepping. The ramp ends at
      // (PROD_X0 - 0.02) * drawW inside the image edge — safely before
      // the cookie's leftmost pixel in EVERY frame (PROD_X0 is the
      // minimum across frames) — so the cookie is never touched. When
      // the image already bleeds off the left edge (mobile, offsetX
      // <= 0) the ramp sits off-screen and this is a no-op.
      const leftFadeW = Math.max(0, (PROD_X0 - 0.02) * drawW);
      if (leftFadeW > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "destination-in";
        const lg = ctx.createLinearGradient(offsetX, 0, offsetX + leftFadeW, 0);
        lg.addColorStop(0, "rgba(0,0,0,0)");
        lg.addColorStop(1, "rgba(0,0,0,1)");
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, cw, ch);
        ctx.restore();
      }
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
      // The overlay is only a positioning container — it stays visible
      // and the HEAD and COPY inside it swap independently (see
      // HANDOVER below). The CSS first-paint opacity (0, hero 1) is
      // overridden by this inline autoAlpha, so all four containers are
      // live and only their children control what you see.
      gsap.set(overlays, { autoAlpha: 1, y: 0 });
      // Per-part initial state: beat 1's head + copy are visible on
      // load; every other beat's head + copy start hidden and 8px low,
      // ready to rise in. (autoAlpha 0 also sets visibility hidden, so
      // a hidden beat's CTA can never be clicked.)
      const parts = overlays.map((ov) => ({
        head: ov.querySelector<HTMLElement>(".seq-head"),
        copy: ov.querySelector<HTMLElement>(".seq-copy"),
      }));
      parts.forEach((p, i) => {
        const els = [p.head, p.copy].filter(
          (el): el is HTMLElement => el !== null
        );
        if (i === 0) gsap.set(els, { autoAlpha: 1, y: 0 });
        else gsap.set(els, { autoAlpha: 0, y: 8 });
      });

      // ONE master timeline, ONE playhead: the frame tween, the progress
      // bar and every text beat live here, so a headline lands exactly
      // when its layer lands and the whole UI reacts to every millimetre
      // of finger movement, forward AND backward. The stage is CSS-sticky
      // (not GSAP-pinned): the trigger is the 400svh track, start "top
      // top", end "bottom bottom" — 300svh of scroll drives the timeline
      // 0 -> 1.
      //
      // Beat windows, aligned to the video's own pacing — fps=10,
      // frame index N ≈ (N)/10 s; entry frames pixel-measured from the
      // extracted frames (frame-to-frame luminance diff + bright-pixel
      // bbox): the chocolate stream first appears at file frame 11
      // (index 10), the marshmallow enters at file frame 43 (index 42,
      // lands ~46–47), the cap enters at file frame 77 (index 76,
      // contacts frame 83). A handover BOUNDARY sits exactly on the
      // entry frame — the incoming HEADLINE reaches full opacity at B,
      // the instant its layer appears, and its copy follows a
      // half-window later — so no layer is ever visible during the
      // previous beat's text. (The old boundaries 0.25/0.50/0.828 put
      // the pour, the marshmallow and the cap each a full beat early.)
      //   Beat 1 graham base:      frames 1–10 alone, chocolate starts 11
      //   Beat 2 chocolate pour:   frames 11–42 pouring/spreading
      //   Beat 3 marshmallow:      enters 43, lands ~47, toasts to ~76
      //   Beat 4 cap + finished:   cap enters 77, descends 78–82,
      //                            CONTACTS frame 83, settles 84–92,
      //                            finished holds 93–100
      // Handover boundaries (progress = frame index / 99):
      //   1→2 at 10/99 = 0.101, 2→3 at 42/99 = 0.424,
      //   3→4 at 76/99 = 0.768.
      const B1 = 10 / 99;
      const B2 = 42 / 99;
      const B3 = 76 / 99;
      const WIN = 0.03; // handover lead: the outgoing head starts swapping WIN before the boundary (see HANDOVER)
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

      // HANDOVER — a sequential slide+fade per part, NEVER a clip wipe.
      // Why the wipe had to go: a vertical clip edge sweeping the whole
      // overlay must cross the headline block and the copy block, and
      // wherever it sits it slices whatever line it is on through the
      // middle of its glyphs — and while it is inside the headline
      // block, the outgoing headline (above the edge, dimmed) and the
      // incoming headline (below it, bright) share the same block and
      // read as one jumbled headline. Staggering the wipe only moves
      // the slicing; it cannot remove it, because the edge still has to
      // cross the text. So each part swaps on its own: the outgoing
      // slides up 8px and fades out, and only once it is fully gone
      // does the incoming slide up from 8px and fade in. Translation +
      // fade can never slice a glyph, and because the swap is
      // sequential the two headlines never share a block. The head and
      // the copy swap on OFFSET windows (head first, copy a half-window
      // later), so at every instant at least one part is fully visible
      // and there is NO blank beat: while the head is swapping, the
      // copy is still there, and while the copy is swapping, the new
      // head is already in. The 8px slide is small enough that the
      // incoming head and the outgoing copy — which briefly coexist in
      // the same desktop column — can never touch: both rise at the
      // same rate, so their 18px gap never closes below 10px.
      // Per boundary B the four parts run:
      //   out head [B-0.030, B-0.015], in head [B-0.015, B],
      //   out copy [B-0.015, B],       in copy [B, B+0.015].
      // The incoming head reaches full opacity exactly at B, so the
      // step indicator (which flips at the entry frame) still matches
      // the headline you are reading.
      const HW = 0.015; // per-part swap window (timeline progress)
      const partOut = (el: HTMLElement | null, at: number) => {
        if (!el) return;
        tl.to(el, { autoAlpha: 0, y: -8, duration: HW }, at);
      };
      const partIn = (el: HTMLElement | null, at: number) => {
        if (!el) return;
        tl.fromTo(
          el,
          { autoAlpha: 0, y: 8 },
          { autoAlpha: 1, y: 0, duration: HW, immediateRender: false },
          at
        );
      };
      const handover = (out: number, inn: number, B: number) => {
        partOut(parts[out]?.head ?? null, B - 2 * HW);
        partIn(parts[inn]?.head ?? null, B - HW);
        partOut(parts[out]?.copy ?? null, B - HW);
        partIn(parts[inn]?.copy ?? null, B);
      };
      // Beat 1 (0.00–0.101): visible on load, swaps out [0.071, 0.101].
      handover(0, 1, B1);
      // Beat 2 (0.101–0.424): swaps in as the chocolate starts pouring,
      // swaps out [0.394, 0.424] as the marshmallow enters.
      handover(1, 2, B2);
      // Beat 3 (0.424–0.768): swaps in as the marshmallow enters,
      // swaps out [0.738, 0.768] as the cap enters.
      handover(2, 3, B3);

      // Beat 2's accent pill fills with the scroll across its window
      // (0.101–0.394, while beat 2 is fully visible), so the pill
      // visibly reacts to the thumb too.
      const pillFill = container.querySelector<HTMLElement>(".beat-pill-fill");
      if (pillFill) {
        tl.fromTo(
          pillFill,
          { scaleX: 0 },
          { scaleX: 1, duration: B2 - WIN - B1, ease: "none" },
          B1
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
