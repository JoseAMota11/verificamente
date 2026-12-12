"use client";

import { useState } from "react";

/** Copies exactly `text` on explicit activation and announces the outcome without moving focus. */
export function CopyButton({ text, label, success, failure }: {
  text: string; label: string; success: string; failure: string;
}) {
  const [feedback, setFeedback] = useState("");

  const copy = async () => {
    setFeedback("");
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(success);
    } catch {
      setFeedback(failure);
    }
  };

  return (
    <div className="copy-control">
      <button className="btn secondary small" type="button" onClick={copy}>
        {label}
      </button>
      <div role="status" className="small">{feedback}</div>
    </div>
  );
}
