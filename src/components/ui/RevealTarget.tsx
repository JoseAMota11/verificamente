"use client";

import { useEffect } from "react";

/** Opens the collapsed section that holds the linked element. In-app links do not do this on their own. */
export function RevealTarget() {
  useEffect(() => {
    const reveal = () => {
      const target = document.getElementById(window.location.hash.slice(1));
      const disclosure = target?.closest("details");
      if (!target || !disclosure || disclosure.open) return;
      disclosure.open = true;
      target.scrollIntoView();
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return null;
}
