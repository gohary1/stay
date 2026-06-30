"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { animate } from "framer-motion";

export default function TransitionCurtain() {
  const pathname = usePathname();
  const curtainRef = useRef<HTMLDivElement>(null);
  const monogramRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(false);
  const prevPathname = useRef(pathname);

  useEffect(() => {
    if (prevPathname.current === pathname) return;
    prevPathname.current = pathname;

    const curtain = curtainRef.current;
    const monogram = monogramRef.current;
    if (!curtain || !monogram) return;

    setActive(true);

    // Slide in from left, hold, slide out to right
    animate(curtain, { x: ["-100%", "0%", "0%", "100%"] }, {
      duration: 0.8,
      times: [0, 0.44, 0.56, 1],
      ease: ["easeInOut", "linear", "easeInOut"],
      onComplete: () => setActive(false),
    });

    // Monogram: fade in during enter, fade out before exit
    animate(monogram, { opacity: [0, 1, 1, 0] }, {
      duration: 0.8,
      times: [0, 0.35, 0.55, 0.85],
      ease: "easeInOut",
    });
  }, [pathname]);

  return (
    <div
      ref={curtainRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        background: "#0A0804",
        zIndex: 200,
        pointerEvents: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transform: "translateX(-100%)",
        visibility: active ? "visible" : "hidden",
      }}
    >
      <span
        ref={monogramRef}
        style={{
          fontFamily: '"Cormorant Garamond", Georgia, serif',
          fontSize: "48px",
          color: "#C9A84C",
          opacity: 0,
          userSelect: "none",
        }}
      >
        ✦
      </span>
    </div>
  );
}
