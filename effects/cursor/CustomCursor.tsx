"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export default function CustomCursor() {
  const [isDesktop, setIsDesktop] = useState(false);
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Dot: snappy follow
  const dotX = useSpring(mouseX, { stiffness: 500, damping: 28 });
  const dotY = useSpring(mouseY, { stiffness: 500, damping: 28 });

  // Circle: laggy follow — the lag creates "personality"
  const circleX = useSpring(mouseX, { stiffness: 150, damping: 20 });
  const circleY = useSpring(mouseY, { stiffness: 150, damping: 20 });

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    setIsDesktop(true);

    function onMove(e: MouseEvent) {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    }

    function isInteractive(target: EventTarget | null): boolean {
      if (!(target instanceof HTMLElement)) return false;
      return !!(
        target.closest("button") ||
        target.closest("a") ||
        target.closest("[data-cursor='expand']")
      );
    }

    function onOver(e: MouseEvent) {
      if (isInteractive(e.target)) setHovered(true);
    }

    function onOut(e: MouseEvent) {
      // Only clear when the cursor leaves the interactive zone entirely.
      // Checking relatedTarget prevents flicker when moving between child nodes.
      if (isInteractive(e.target) && !isInteractive(e.relatedTarget)) {
        setHovered(false);
      }
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseover", onOver);
    window.addEventListener("mouseout", onOut);

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      window.removeEventListener("mouseout", onOut);
    };
  }, [mouseX, mouseY]);

  if (!isDesktop) return null;

  return (
    <>
      {/* Small dot — snappy, centered via negative top/left offset */}
      <motion.div
        style={{
          translateX: dotX,
          translateY: dotY,
          position: "fixed",
          top: -4,
          left: -4,
          width: 8,
          height: 8,
          borderRadius: "50%",
          backgroundColor: "#C9A84C",
          pointerEvents: "none",
          zIndex: 9999,
        }}
      />

      {/* Large circle — laggy, expands on hover */}
      <motion.div
        animate={{
          scale: hovered ? 1.8 : 1,
          opacity: hovered ? 0.6 : 1,
        }}
        transition={{ duration: 0.2 }}
        style={{
          translateX: circleX,
          translateY: circleY,
          position: "fixed",
          top: -18,
          left: -18,
          width: 36,
          height: 36,
          borderRadius: "50%",
          border: "1px solid #C9A84C",
          backgroundColor: "transparent",
          pointerEvents: "none",
          zIndex: 9999,
        }}
      />
    </>
  );
}
