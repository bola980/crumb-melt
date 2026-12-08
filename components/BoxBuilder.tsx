"use client";
import { useEffect, useMemo, useState } from "react";
import { scrollToId } from "./SiteNav";

type FlavorId = "classic" | "caramel" | "espresso" | "biscoff";

interface Flavor {
  id: FlavorId;
  name: string;
  img: string;
  desc: string;
  kcal: string;
  tags: string[];
}

const FLAVORS: Flavor[] = [
  {
    id: "classic",
    name: "Classic Brown Butter Choc Chip",
    img: "/flavor-classic.webp",
    desc: "The original. Brown butter dough, pools of 72% Belgian dark chocolate, Maldon flakes on top.",
    kcal: "380 kcal",
    tags: ["Contains: gluten, dairy, egg", "Nut-free recipe"],
  },
  {
    id: "caramel",
    name: "Salted Caramel Pecan",
    img: "/flavor-caramel.webp",
    desc: "Buttery caramel folded through the dough, toasted pecans pressed in, a second caramel drizzle to finish.",
    kcal: "410 kcal",
    tags: ["Contains: gluten, dairy, egg, pecan"],
  },
  {
    id: "espresso",
    name: "Double Fudge Espresso",
    img: "/flavor-espresso.webp",
    desc: "Near-black cocoa dough, fudge chunks and a shot of espresso that makes the chocolate taste louder.",
    kcal: "395 kcal",
    tags: ["Contains: gluten, dairy, egg", "Caffeine: ~12mg"],
  },
  {
    id: "biscoff",
    name: "Biscoff Stuffed",
    img: "/flavor-biscoff.webp",
    desc: "A molten core of caramelised biscuit spread inside a spiced brown-sugar shell. Our most re-ordered cookie.",
    kcal: "430 kcal",
    tags: ["Contains: gluten, dairy, egg, soy"],
  },
];

const PRICES: Record<6 | 12, number> = { 6: 24, 12: 44 };

const EMPTY_COUNTS: Record<FlavorId, number> = {
  classic: 0,
  caramel: 0,
  espresso: 0,
  biscoff: 0,
};

export default function BoxBuilder() {
  const [boxSize, setBoxSize] = useState<6 | 12>(6);
  const [counts, setCounts] = useState<Record<FlavorId, number>>(EMPTY_COUNTS);
  const [addStack, setAddStack] = useState<FlavorId[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [ordered, setOrdered] = useState(false);

  const total = useMemo(
    () => FLAVORS.reduce((s, f) => s + counts[f.id], 0),
    [counts]
  );

  const inc = (id: FlavorId) => {
    if (total >= boxSize) return;
    setCounts((c) => ({ ...c, [id]: c[id] + 1 }));
    setAddStack((s) => [...s, id]);
  };

  const dec = (id: FlavorId) => {
    if (counts[id] === 0) return;
    setCounts((c) => ({ ...c, [id]: c[id] - 1 }));
    setAddStack((s) => {
      const ix = [...s].lastIndexOf(id);
      if (ix === -1) return s;
      const next = [...s];
      next.splice(ix, 1);
      return next;
    });
  };

  const changeSize = (sz: 6 | 12) => {
    let nextCounts = { ...counts };
    let nextStack = [...addStack];
    let n = total;
    while (n > sz && nextStack.length) {
      const popped = nextStack.pop() as FlavorId;
      nextCounts[popped] -= 1;
      n -= 1;
    }
    setBoxSize(sz);
    setCounts(nextCounts);
    setAddStack(nextStack);
  };

  const chosen = FLAVORS.filter((f) => counts[f.id] > 0);
  const full = total === boxSize;

  // The reveal section's "Order a 6-Pack" button sets the box to 6.
  useEffect(() => {
    const onSetSize = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (detail === 6 || detail === 12) changeSize(detail);
    };
    window.addEventListener("crumb:set-size", onSetSize);
    return () => window.removeEventListener("crumb:set-size", onSetSize);
    // changeSize reads the latest counts via closure over total/counts/addStack.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, counts, addStack]);

  const reviewLabel = full
    ? `Review your box — $${PRICES[boxSize]}`
    : total === 0
      ? "Fill your box to continue"
      : `Add ${boxSize - total} more to fill the box`;

  const closeModal = () => {
    setReviewOpen(false);
    if (ordered) {
      setOrdered(false);
      setCounts(EMPTY_COUNTS);
      setAddStack([]);
    }
  };

  return (
    <div className="builder" id="builder">
      <div className="size-toggle" role="group" aria-label="Box size">
        <button
          type="button"
          id="size6"
          aria-pressed={boxSize === 6}
          className={boxSize === 6 ? "active" : ""}
          onClick={() => changeSize(6)}
        >
          <strong>6-Pack</strong>
          <span>$24 · $4.00 a cookie</span>
        </button>
        <button
          type="button"
          id="size12"
          aria-pressed={boxSize === 12}
          className={boxSize === 12 ? "active" : ""}
          onClick={() => changeSize(12)}
        >
          <strong>12-Pack</strong>
          <span>$44 · $3.67 a cookie — save $4</span>
        </button>
      </div>

      <div className="flavor-grid" id="flavorGrid">
        {FLAVORS.map((f) => (
          <article className="card" key={f.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={f.img}
              alt={`${f.name} cookie, macro photo`}
              loading="lazy"
            />
            <div className="card-body">
              <div className="card-top">
                <h3>{f.name}</h3>
                <span className="kcal">{f.kcal}</span>
              </div>
              <p>{f.desc}</p>
              <div className="tags">
                {f.tags.map((t, i) => (
                  <span key={t} className={`tag${i > 0 ? " plain" : ""}`}>
                    {t}
                  </span>
                ))}
              </div>
              <div className="stepper">
                <span className="lbl">In your box</span>
                <div className="ctl">
                  <button
                    className="step-btn"
                    type="button"
                    disabled={counts[f.id] === 0}
                    aria-label={`Remove one ${f.name}`}
                    onClick={() => dec(f.id)}
                  >
                    −
                  </button>
                  <span className="qty">{counts[f.id]}</span>
                  <button
                    className="step-btn plus"
                    type="button"
                    disabled={total >= boxSize}
                    aria-label={`Add one ${f.name}`}
                    onClick={() => inc(f.id)}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="box-summary">
        <div className="slots" id="slots" aria-hidden="true">
          {Array.from({ length: boxSize }).map((_, i) => (
            <span key={i} className={`slot${i < total ? " filled" : ""}`}>
              {i < total ? "✓" : ""}
            </span>
          ))}
        </div>
        <div className="box-bar-track">
          <div
            className="box-bar"
            id="boxBar"
            style={{ width: `${(total / boxSize) * 100}%` }}
          />
        </div>
        <div className="box-lines" id="boxLines">
          {chosen.length === 0 ? (
            <span className="box-empty">
              Your box is empty — add a cookie above to get started.
            </span>
          ) : (
            chosen.map((f) => (
              <div className="box-line" key={f.id}>
                <span>{f.name}</span>
                <span>× {counts[f.id]}</span>
              </div>
            ))
          )}
        </div>
        <div className="box-total">
          <span id="totalLabel">
            {boxSize}-PACK · {total} OF {boxSize}
          </span>
          <span id="totalPrice">${PRICES[boxSize]}</span>
        </div>
        <button
          type="button"
          className="btn btn-dark btn-block"
          id="reviewBtn"
          disabled={!full}
          onClick={() => {
            setOrdered(false);
            setReviewOpen(true);
          }}
        >
          {reviewLabel}
        </button>
      </div>

      {reviewOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Your box, reviewed"
          onClick={closeModal}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            {ordered ? (
              <>
                <h3>Your box is in the oven.</h3>
                <p>
                  Order received for this demo — no payment was taken and
                  nothing ships. But if it were real, you&rsquo;d smell the
                  brown butter by morning.
                </p>
                <button
                  type="button"
                  className="btn btn-dark btn-block"
                  onClick={closeModal}
                >
                  Back to the cookies
                </button>
              </>
            ) : (
              <>
                <h3>Your box, reviewed</h3>
                <p className="modal-sub">
                  {boxSize}-Pack · baked to order tomorrow at 6 AM
                </p>
                <div className="box-lines modal-lines">
                  {chosen.map((f) => (
                    <div className="box-line" key={f.id}>
                      <span>{f.name}</span>
                      <span>× {counts[f.id]}</span>
                    </div>
                  ))}
                </div>
                <div className="box-total">
                  <span>Total</span>
                  <span>${PRICES[boxSize]}</span>
                </div>
                <p className="modal-note">
                  Checkout preview — this demo storefront doesn&rsquo;t take
                  payment. In the real shop, this is where card and delivery
                  details would go.
                </p>
                <button
                  type="button"
                  className="btn btn-dark btn-block"
                  onClick={() => setOrdered(true)}
                >
                  Place order
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-block"
                  onClick={closeModal}
                >
                  Keep browsing
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function OrderSixButton() {
  return (
    <button
      type="button"
      className="btn btn-dark"
      onClick={() => {
        window.dispatchEvent(new CustomEvent("crumb:set-size", { detail: 6 }));
        scrollToId("#builder");
      }}
    >
      Order a 6-Pack — $24
    </button>
  );
}
