"use client";
import { useEffect, useState } from "react";
import type Lenis from "lenis";

const LINKS = [
  { label: "Flavors", href: "#flavors" },
  { label: "Craft", href: "#craft" },
  { label: "Ingredients", href: "#ingredients" },
  { label: "Story", href: "#story" },
];

export function scrollToId(selector: string) {
  const el = document.querySelector(selector);
  if (!el) return;
  const lenis = (window as unknown as { __lenis?: Lenis }).__lenis;
  if (lenis) {
    lenis.scrollTo(el as HTMLElement, { offset: -64 });
  } else {
    (el as HTMLElement).scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

export default function SiteNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open ]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 900) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open ]);

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    // Let the menu close first so Lenis measures the open page.
    requestAnimationFrame(() => scrollToId(href));
  };

  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <a
            href="#top"
            className="brand"
            onClick={go("#top")}
            aria-label="Crumb and Melt — back to top"
          >
            CRUMB <span className="brand-amp">&amp;</span> MELT
          </a>
          <nav className="desktop-nav" aria-label="Primary">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} onClick={go(l.href)}>
                {l.label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-dark btn-sm"
              onClick={(e) => {
                e.preventDefault();
                scrollToId("#builder");
              }}
            >
              Build Your Box
            </button>
            <button
              type="button"
              className="nav-toggle"
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((v) => !v)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-menu${open ? " open" : ""}`} aria-hidden={!open}>
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} onClick={go(l.href)} tabIndex={open ? 0 : -1}>
            {l.label}
          </a>
        ))}
        <button
          type="button"
          className="btn btn-dark"
          tabIndex={open ? 0 : -1}
          onClick={() => {
            setOpen(false);
            requestAnimationFrame(() => scrollToId("#builder"));
          }}
        >
          Build Your Box
        </button>
      </div>
    </>
  );
}
