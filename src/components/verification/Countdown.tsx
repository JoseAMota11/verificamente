"use client";

import { useEffect, useState } from "react";

/** Whole seconds left until a `Date.now()` time, or 0. It uses the clock, so a suspended tab catches up. */
export function useSecondsUntil(until: number | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  const seconds = until === undefined ? 0 : Math.max(0, Math.ceil((until - now) / 1_000));
  const running = seconds > 0;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [running, until]);
  return seconds;
}

/** Visible time left. Not a live region: a screen reader reads it on demand instead of every second. */
export function Countdown({ until }: { until: number }) {
  const seconds = useSecondsUntil(until);
  return <strong className="countdown">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</strong>;
}
