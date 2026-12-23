"use client";

import { useEffect, useState } from "react";

/** How long each letter takes, in ms. */
export const TYPE_MS = 22;

/** Text typed letter by letter. A new text restarts the typing. */
export function useTypewriter(text: string) {
  const [typed, setTyped] = useState({ text, count: 0 });
  if (typed.text !== text) setTyped({ text, count: 0 });
  const count = typed.text === text ? typed.count : 0;
  const done = count >= text.length;

  // The clock sets the count, not the number of ticks, so a slow frame does
  // not slow the typing down.
  useEffect(() => {
    if (done) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const letters = Math.floor((performance.now() - start) / TYPE_MS);
      setTyped({ text, count: Math.min(letters, text.length) });
    }, TYPE_MS);
    return () => window.clearInterval(id);
  }, [text, done]);

  return {
    shown: text.slice(0, count),
    done,
    skip: () => setTyped({ text, count: text.length }),
  };
}
