"use client";

import { useEffect, useMemo, useState } from "react";
import { VisuallyHidden } from "@dechasaejara/react";
import type { Locale } from "@/lib/i18n";

function graphemes(text: string, locale: Locale): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return [
      ...new Intl.Segmenter(locale, { granularity: "grapheme" }).segment(text),
    ].map((part) => part.segment);
  }
  return [...text];
}

function timingFor(locale: Locale, length: number) {
  const charMs = locale === "am" ? 110 : 80;
  const eraseMs = Math.round(charMs * 0.55);
  const holdFullMs = 2000 + length * 45;
  const holdEmptyMs = locale === "am" ? 720 : 560;
  const startDelayMs = locale === "am" ? 400 : 320;
  return { charMs, eraseMs, holdFullMs, holdEmptyMs, startDelayMs };
}

export function LoginSignInTypewriter({
  text,
  locale,
  animate = true,
}: {
  text: string;
  locale: Locale;
  animate?: boolean;
}) {
  const segments = useMemo(() => graphemes(text, locale), [text, locale]);
  const [index, setIndex] = useState(() => (animate ? 0 : segments.length));
  const [showCursor, setShowCursor] = useState(false);

  useEffect(() => {
    if (!animate) {
      setIndex(segments.length);
      setShowCursor(false);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setIndex(segments.length);
      setShowCursor(false);
      return;
    }

    setShowCursor(true);

    const { charMs, eraseMs, holdFullMs, holdEmptyMs, startDelayMs } = timingFor(
      locale,
      segments.length,
    );

    let cancelled = false;
    let timeout = 0;
    let count = 0;
    let phase: "type" | "holdFull" | "delete" | "holdEmpty" = "type";

    const schedule = (delay: number, fn: () => void) => {
      timeout = window.setTimeout(fn, delay);
    };

    const tick = () => {
      if (cancelled) return;

      if (phase === "type") {
        count += 1;
        setIndex(count);
        if (count >= segments.length) {
          phase = "holdFull";
          schedule(holdFullMs, tick);
        } else {
          schedule(charMs, tick);
        }
        return;
      }

      if (phase === "holdFull") {
        phase = "delete";
        schedule(eraseMs, tick);
        return;
      }

      if (phase === "delete") {
        count -= 1;
        setIndex(count);
        if (count <= 0) {
          count = 0;
          setIndex(0);
          phase = "holdEmpty";
          schedule(holdEmptyMs, tick);
        } else {
          schedule(eraseMs, tick);
        }
        return;
      }

      phase = "type";
      schedule(charMs, tick);
    };

    count = 0;
    setIndex(0);
    phase = "type";
    schedule(startDelayMs, tick);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      setShowCursor(false);
    };
  }, [animate, locale, segments]);

  return (
    <>
      <VisuallyHidden>{text}</VisuallyHidden>
      <span className="login-signin-typewriter" aria-hidden>
        {segments.slice(0, index).join("")}
        {showCursor ? <span className="login-signin-typewriter-cursor" /> : null}
      </span>
    </>
  );
}