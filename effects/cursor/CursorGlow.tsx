"use client";

import { useEffect } from "react";

export default function CursorGlow() {
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const handlers: Array<{ el: Element; fn: (e: Event) => void }> = [];

    document.querySelectorAll(".glow-section").forEach((el) => {
      const fn = (e: Event) => {
        const me = e as MouseEvent;
        const rect = el.getBoundingClientRect();
        (el as HTMLElement).style.setProperty("--mouse-x", `${me.clientX - rect.left}px`);
        (el as HTMLElement).style.setProperty("--mouse-y", `${me.clientY - rect.top}px`);
      };
      el.addEventListener("mousemove", fn);
      handlers.push({ el, fn });
    });

    return () => {
      handlers.forEach(({ el, fn }) => el.removeEventListener("mousemove", fn));
    };
  }, []);

  return null;
}
