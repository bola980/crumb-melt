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
      <ScrollSequence frameCount={90} framePath={framePath}>
        {/* 1 — Hero */}
        <div className="seq-overlay seq-overlay--hero" aria-label="Made to melt">
          <span className="seq-step">
            <b>01</b> / 06 — Graham
          </span>
          <div className="seq-head">
            <span className="kicker">Warm small-batch cookies</span>
            <h1>
              Made to <em>melt,</em>
            </h1>
            <p>
              One chocolate chip cookie, rebuilt as the ultimate s&rsquo;mores.
              It starts as a single cookie — keep scrolling and watch
              chocolate, marshmallow and a second cookie turn it into the
              stack.
            </p>
          </div>
          <div className="seq-copy">
            <div className="cta-row">
              <button
                type="button"
                className="btn btn-dark"
                onClick={() => scrollToId("#builder")}
              >
                Build Your Box
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => scrollToId("#craft")}
              >
                Watch it stack
              </button>
            </div>
            <span className="scroll-hint">Scroll — watch it stack</span>
          </div>
        </div>

        {/* 2 — Layer 01 */}
        <div className="seq-overlay" aria-label="Dark at heart">
          <span className="seq-step">
            <b>02</b> / 06 — Chocolate
          </span>
          <div className="seq-head">
            <span className="kicker">Layer 01 · The Base &amp; The Dark</span>
            <h2>
              Dark at <em>heart,</em>
            </h2>
          </div>
          <div className="seq-copy">
            <p>
              Everything stands on a honey graham cookie base — then a full
              disc of 72% Belgian dark is melted and poured over it warm, so
              it runs down the sides and pools in every crack of the graham.
            </p>
            <Specs
              items={[
                ["Base", "honey graham, honey-baked"],
                ["Cacao", "72% Belgian dark"],
                ["Form", "poured, never chipped"],
              ]}
            />
          </div>
        </div>

        {/* 3 — Layer 02 */}
        <div className="seq-overlay" aria-label="Toasted to perfection">
          <span className="seq-step">
            <b>03</b> / 06 — Marshmallow
          </span>
          <div className="seq-head">
            <span className="kicker">Layer 02 · The Torch</span>
            <h2>
              Toasted to <em>perfection,</em>
            </h2>
          </div>
          <div className="seq-copy">
            <p>
              A thick slab of marshmallow lands on the chocolate, torched to
              order until the top blisters gold and the centre turns to
              pull-apart goo.
            </p>
            <Specs
              items={[
                ["Torch", "caramelised top"],
                ["Centre", "molten, pull-apart"],
                ["Cut", "full-width slab"],
              ]}
            />
          </div>
        </div>

        {/* 4 — Layer 03 */}
        <div className="seq-overlay" aria-label="The perfect stack">
          <span className="seq-step">
            <b>04</b> / 06 — Cap
          </span>
          <div className="seq-head">
            <span className="kicker">Layer 03 · The Cap</span>
            <h2>
              The perfect <em>stack,</em>
            </h2>
          </div>
          <div className="seq-copy">
            <p>
              One final cookie goes on warm — brown butter chocolate chip,
              Maldon flakes on top — and presses the whole stack together.
              Four layers, one bite, zero shortcuts.
            </p>
            <Specs
              items={[
                ["Cap", "brown butter choc chip"],
                ["Salt", "Maldon flakes"],
                ["Build", "four layers, by hand"],
              ]}
            />
          </div>
        </div>

        {/* 5 — Texture */}
        <div className="seq-overlay" aria-label="Feel the melt">
          <span className="seq-step">
            <b>05</b> / 06 — Melt
          </span>
          <div className="seq-head">
            <span className="kicker">The Texture</span>
            <h2>
              Feel the <em>melt,</em>
            </h2>
          </div>
          <div className="seq-copy">
            <p>
              Split it and the centre gives: chocolate gloss, marshmallow
              pull, graham crunch holding the edges. Warm isn&rsquo;t a serving
              suggestion — it&rsquo;s the whole point.
            </p>
            <Specs
              items={[
                ["Centre", "molten"],
                ["Edge", "graham crunch"],
                ["Serve", "warm, always"],
              ]}
            />
          </div>
        </div>

        {/* 6 — Reveal */}
        <div className="seq-overlay" aria-label="Impossible to resist">
          <span className="seq-step">
            <b>06</b> / 06 — Reveal
          </span>
          <div className="seq-head">
            <span className="kicker">The Reveal</span>
            <h2>
              Impossible to <em>resist.</em>
            </h2>
          </div>
          <div className="seq-copy">
            <p>
              That&rsquo;s the stack — baked at 6 AM, gone by the weekend.
              Build your box below: six or twelve, mixed any way you like,
              still warm when it lands.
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
                  <span>Full-width slab, torched to order</span>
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
            <p
              style={{
                color: "#4d463d",
                marginBottom: "8px",
                maxWidth: "560px",
              }}
            >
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
