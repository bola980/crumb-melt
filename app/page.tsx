"use client";
import ScrollSequence from "@/components/ScrollSequence";
import BoxBuilder, { OrderSixButton } from "@/components/BoxBuilder";
import { scrollToId } from "@/components/SiteNav";

// Module-level so ScrollSequence's effect never re-runs.
const framePath = (i: number) =>
  `/frames/frame_${String(i + 1).padStart(4, "0")}.webp`;

function Specs({ items }: { items: [string, string][] }) {
  return (
    <ul className="specs">
      {items.map(([label, value]) => (
        <li key={label}>
          <b>{label}</b> · {value}
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <main id="top">
      <ScrollSequence frameCount={100} framePath={framePath}>
        {/* 1 — Honey Graham Base (0.00–0.22) */}
        <div className="seq-overlay seq-overlay--hero" aria-label="Honey graham base">
          <div className="seq-head">
            <span className="kicker">Step 01 · The Base</span>
            <h1>
              Honey graham, <em>first.</em>
            </h1>
          </div>
          <div className="seq-copy">
            <p>
              Everything stands on a honey graham — honey-baked, edges
              caramelised. One cookie, and it&rsquo;s already the whole
              foundation. Keep scrolling and watch it become the stack.
            </p>
            <span className="scroll-hint">
              <span className="beat-dot" aria-hidden="true" />
              Scroll — watch it stack
            </span>
          </div>
        </div>

        {/* 2 — 72% Melted Belgian Dark (0.25–0.48) */}
        <div className="seq-overlay" aria-label="72 percent melted Belgian dark">
          <div className="seq-head">
            <span className="kicker">Step 02 · The Dark</span>
            <h2>
              72% melted <em>Belgian dark.</em>
            </h2>
          </div>
          <div className="seq-copy">
            <p>
              Chocolate pours in warm — a full disc of 72% Belgian dark,
              pooled into every crack of the graham. Poured, never chipped.
            </p>
            <div className="beat-pill" aria-hidden="true">
              <span className="beat-pill-fill" />
              <span className="beat-pill-label">72% cacao · poured warm</span>
            </div>
            <Specs
              items={[
                ["Base", "honey graham, honey-baked"],
                ["Cacao", "72% Belgian dark"],
                ["Form", "poured, never chipped"],
              ]}
            />
          </div>
        </div>

        {/* 3 — Torched Marshmallow (0.50–0.72) */}
        <div className="seq-overlay" aria-label="Torched marshmallow">
          <div className="seq-head">
            <span className="kicker">Step 03 · The Torch</span>
            <h2>
              Torched <em>marshmallow.</em>
            </h2>
          </div>
          <div className="seq-copy">
            <p>
              A thick cube of marshmallow lands on the chocolate, torched to
              order until the top blisters gold and the centre turns to
              pull-apart goo.
            </p>
            <Specs
              items={[
                ["Torch", "caramelised top"],
                ["Centre", "molten, pull-apart"],
                ["Cut", "single toasted cube"],
              ]}
            />
          </div>
        </div>

        {/* 4 — The Finished Stack (0.75–1.00) */}
        <div className="seq-overlay" aria-label="The finished stack">
          <div className="seq-head">
            <span className="kicker">Step 04 · The Stack</span>
            <h2>
              The finished <em>stack.</em>
            </h2>
          </div>
          <div className="seq-copy">
            <p>
              One final cookie goes on warm — brown butter chocolate chip,
              Maldon flakes on top — and presses the whole stack together.
              Four layers, one bite, zero shortcuts.
            </p>
            <div className="cta-row">
              <OrderSixButton />
              <span className="note-line">
                Free delivery over $40 · Still warm on arrival
              </span>
            </div>
          </div>
        </div>
      </ScrollSequence>

      {/* ---- everything below the story scrolls normally ---- */}
      <div className="lower">
        <div className="stats">
          <div className="wrap stats-grid">
            <div className="stat">
              <b>6 AM</b>
              <span>first trays out of the oven</span>
            </div>
            <div className="stat">
              <b>24 hrs</b>
              <span>dough rested before baking</span>
            </div>
            <div className="stat">
              <b>0</b>
              <span>cookies ever frozen or stocked</span>
            </div>
            <div className="stat">
              <b>Same day</b>
              <span>baked &amp; shipped</span>
            </div>
          </div>
        </div>

        <section className="section" id="ingredients">
          <div className="wrap">
            <div className="section-head">
              <h2>
                Nothing to <em>hide.</em>
              </h2>
              <p>
                Six things go into the stack. Nothing else. Every one of them
                is there because the cookie falls apart — in the wrong way —
                without it.
              </p>
            </div>
            <ol className="ing-list">
              <li>
                <span className="num">01</span>
                <div>
                  <b>Brown butter</b>
                  <span>Browned in-house every morning, never bottled</span>
                </div>
              </li>
              <li>
                <span className="num">02</span>
                <div>
                  <b>Belgian dark chocolate</b>
                  <span>72% cacao, poured as a disc — never chips</span>
                </div>
              </li>
              <li>
                <span className="num">03</span>
                <div>
                  <b>Honey graham</b>
                  <span>Real honey, edges baked to caramel</span>
                </div>
              </li>
              <li>
                <span className="num">04</span>
                <div>
                  <b>Marshmallow</b>
                  <span>Single toasted cube, torched to order</span>
                </div>
              </li>
              <li>
                <span className="num">05</span>
                <div>
                  <b>Maldon sea salt</b>
                  <span>Flakes on the cap, pressed in warm</span>
                </div>
              </li>
              <li>
                <span className="num">06</span>
                <div>
                  <b>Rested dough</b>
                  <span>Chilled 24 hours before it ever sees the oven</span>
                </div>
              </li>
            </ol>
          </div>
        </section>

        <section className="section" id="flavors">
          <div className="wrap">
            <div className="section-head">
              <h2>
                The four <em>signatures</em>
              </h2>
              <p>
                Tap + to drop cookies into your box. Mix any flavours — the
                box price stays flat.
              </p>
            </div>
            <h3
              style={{
                fontSize: "26px",
                marginBottom: "6px",
              }}
            >
              Build your box
            </h3>
            <p className="flavor-sub">
              One flat price per box. Fill every slot, then review before
              checkout.
            </p>
            <BoxBuilder />
          </div>
        </section>

        <section className="section" id="story">
          <div className="wrap">
            <div className="section-head">
              <h2>
                From our oven to <em>your door</em>
              </h2>
            </div>
            <div className="process-grid">
              <div className="step">
                <span className="num">01</span>
                <h3>You build it</h3>
                <p>
                  Pick your six or twelve. Every box is mixed by hand,
                  exactly as you specced it.
                </p>
              </div>
              <div className="step">
                <span className="num">02</span>
                <h3>We bake it</h3>
                <p>
                  Orders go into the next morning&rsquo;s bake — brown butter,
                  rested dough, salt on top.
                </p>
              </div>
              <div className="step">
                <span className="num">03</span>
                <h3>It lands warm</h3>
                <p>
                  Insulated box, same-day dispatch. Ten seconds in the oven
                  at home and it&rsquo;s gooey again.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <h2>
                People keep <em>the box</em>
              </h2>
            </div>
            <div className="quotes">
              <blockquote className="quote">
                <p>
                  &ldquo;The middle was still liquid. I didn&rsquo;t know a
                  shipped cookie could do that.&rdquo;
                </p>
                <cite>MARA J. — BOSTON</cite>
              </blockquote>
              <blockquote className="quote">
                <p>
                  &ldquo;Biscoff Stuffed should be illegal in at least nine
                  states. Ordered the 12-pack twice.&rdquo;
                </p>
                <cite>DEVON K. — AUSTIN</cite>
              </blockquote>
              <blockquote className="quote">
                <p>
                  &ldquo;You can taste the brown butter before the chocolate
                  even hits. This is the one.&rdquo;
                </p>
                <cite>PRIYA S. — CHICAGO</cite>
              </blockquote>
            </div>
          </div>
        </section>

        <footer className="site-footer">
          <div className="wrap">
            <div className="footer-inner">
              <div className="footer-brand">
                <a
                  href="#top"
                  className="brand"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToId("#top");
                  }}
                >
                  CRUMB <span className="brand-amp">&amp;</span> MELT
                </a>
                <p>
                  Warm small-batch cookies. Baked every morning, gone by the
                  weekend.
                </p>
              </div>
              <nav className="footer-links" aria-label="Footer">
                <a
                  href="#flavors"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToId("#flavors");
                  }}
                >
                  Flavours
                </a>
                <a
                  href="#builder"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToId("#builder");
                  }}
                >
                  Build a box
                </a>
                <a
                  href="#top"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToId("#top");
                  }}
                >
                  The stack
                </a>
              </nav>
            </div>
            <p className="footer-small">
              CRUMB &amp; MELT — demo storefront. Baked at 6 AM, gone by the
              weekend.
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}
