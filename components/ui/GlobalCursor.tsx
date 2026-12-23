"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

function isModalDialogOpen() {
  return Boolean(document.querySelector("dialog[open]"));
}

const INTERACTIVE =
  "a,button,[role='button'],[role='link'],input,textarea,select,label,summary,[data-cursor='pointer'],.card-interactive,.agency-button,.create-btn,.agency-data-grid-row";

const TEXT_TARGET =
  "input,textarea,select,[contenteditable='true'],[contenteditable=''],.ProseMirror";

type TrailPoint = { x: number; y: number; id: number };

/**
 * Global pointer chrome for fine-pointer desktops.
 * Skips touch / coarse pointers and prefers-reduced-motion.
 */
export function GlobalCursor() {
  const [enabled, setEnabled] = useState(false);
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  const trailIdRef = useRef(0);
  const state = useRef({
    x: -100,
    y: -100,
    rx: -100,
    ry: -100,
    visible: false,
    hover: false,
    text: false,
    down: false,
    trails: [] as TrailPoint[],
  });

  useEffect(() => {
    setPortalHost(document.body);
  }, []);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setEnabled(fine.matches && !motion.matches);
    sync();
    fine.addEventListener("change", sync);
    motion.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      motion.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!enabled || !el) return;

    if (typeof el.showPopover !== "function") {
      el.removeAttribute("popover");
      return;
    }

    try {
      if (!el.matches(":popover-open")) el.showPopover();
    } catch {
      el.removeAttribute("popover");
    }

    return () => {
      try {
        if (el.matches(":popover-open")) el.hidePopover();
      } catch {
        /* ignore */
      }
    };
  }, [enabled, portalHost]);

  useEffect(() => {
    if (!enabled) return;

    document.documentElement.classList.add("egms-cursor-on");

    const syncModalSuppression = () => {
      const blocked = isModalDialogOpen();
      document.documentElement.classList.toggle("egms-cursor-modal-open", blocked);
    };

    const paint = () => {
      const s = state.current;
      const blocked = isModalDialogOpen();
      s.rx += (s.x - s.rx) * 0.22;
      s.ry += (s.y - s.ry) * 0.22;

      const show = s.visible && !s.text && !blocked;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) translate(-50%, -50%) scale(${
          s.down ? 0.55 : s.hover ? 0.35 : 1
        })`;
        dotRef.current.style.opacity = show ? "1" : "0";
      }
      if (ringRef.current) {
        const scale = s.down ? 0.72 : s.hover ? 1.55 : 1;
        ringRef.current.style.transform = `translate3d(${s.rx}px, ${s.ry}px, 0) translate(-50%, -50%) scale(${scale})`;
        ringRef.current.style.opacity = show ? (s.hover ? "0.95" : "0.75") : "0";
        ringRef.current.dataset.hover = s.hover ? "1" : "0";
      }
      if (trailRef.current) {
        const nodes = trailRef.current.children;
        for (let i = 0; i < nodes.length; i += 1) {
          const el = nodes[i] as HTMLElement;
          const point = s.trails[i];
          if (!point || !show) {
            el.style.opacity = "0";
            continue;
          }
          const life = 1 - i / Math.max(s.trails.length, 1);
          el.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%) scale(${0.35 + life * 0.65})`;
          el.style.opacity = String(life * 0.45);
        }
      }

      rafRef.current = requestAnimationFrame(paint);
    };
    rafRef.current = requestAnimationFrame(paint);

    let lastTrail = 0;
    const onMove = (event: PointerEvent) => {
      const s = state.current;
      s.x = event.clientX;
      s.y = event.clientY;
      s.visible = true;

      const target = event.target;
      if (target instanceof Element) {
        s.hover = Boolean(target.closest(INTERACTIVE));
        s.text = Boolean(target.closest(TEXT_TARGET));
      }

      const now = performance.now();
      if (now - lastTrail > 28 && !s.text) {
        lastTrail = now;
        trailIdRef.current += 1;
        s.trails.unshift({ x: s.x, y: s.y, id: trailIdRef.current });
        if (s.trails.length > 8) s.trails.length = 8;
      }
    };

    const onLeave = () => {
      state.current.visible = false;
    };
    const onDown = () => {
      state.current.down = true;
    };
    const onUp = () => {
      state.current.down = false;
    };

    syncModalSuppression();
    const modalObserver = new MutationObserver(syncModalSuppression);
    modalObserver.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["open"],
    });

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(rafRef.current);
      modalObserver.disconnect();
      document.documentElement.classList.remove("egms-cursor-on");
      document.documentElement.classList.remove("egms-cursor-modal-open");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [enabled]);

  if (!enabled || !portalHost) return null;

  return createPortal(
    <div ref={rootRef} className="egms-cursor" popover="manual" aria-hidden>
      <div ref={trailRef} className="egms-cursor-trail">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className="egms-cursor-spark" />
        ))}
      </div>
      <div ref={ringRef} className="egms-cursor-ring" />
      <div ref={dotRef} className="egms-cursor-dot" />
    </div>,
    portalHost,
  );
}
