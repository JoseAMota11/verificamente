"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Icon, type IconName } from "@/components/ui/Icon";
import { primaryNav } from "./navigation";

// The shared sprite has no home glyph; this one follows its 24 px, 1.75 stroke style.
function HomeGlyph() {
  return (
    <svg className="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
      <path fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" d="M3.5 11 12 4l8.5 7M6 9.5v10h12v-10M10 19.5v-5h4v5" />
    </svg>
  );
}

const menuIcons: Record<Exclude<(typeof primaryNav)[number]["href"], "/">, IconName> = {
  "/verificar": "contrast",
  "/casos": "example",
  "/fuentes": "source",
  "/aprender": "learn",
  "/orientacion": "guide",
};

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close the menu after navigation (adjusting state during render, per React guidance).
  if (open && openedAt !== pathname) setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // A detail route keeps its section marked, without claiming to be the section page itself.
  const current = (href: string) =>
    pathname === href ? "page" : href !== "/" && pathname.startsWith(`${href}/`) ? "true" : undefined;

  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Logo />
        <nav className="nav" aria-label="Principal">
          {primaryNav.map((item) => (
            <Link key={item.href} href={item.href} aria-current={current(item.href)}>
              {item.label}
            </Link>
          ))}
        </nav>
        <button
          ref={buttonRef}
          className="btn secondary small menu-btn"
          type="button"
          aria-expanded={open}
          aria-controls="menu-movil"
          onClick={() => {
            setOpenedAt(pathname);
            setOpen((value) => !value);
          }}
        >
          <Icon name={open ? "close" : "menu"} />
          {open ? "Cerrar" : "Menú"}
        </button>
      </div>
      <nav id="menu-movil" className="mobile-nav" data-open={open} aria-label="Menú principal" hidden={!open}>
        <ul className="wrap">
          {primaryNav.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={current(item.href)}
                onClick={() => {
                  setOpen(false);
                  // The link is about to be hidden: hand focus back to the toggle instead of losing it.
                  buttonRef.current?.focus();
                }}
              >
                {item.href === "/" ? <HomeGlyph /> : <Icon name={menuIcons[item.href]} />}
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
