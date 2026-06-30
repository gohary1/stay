"use client";

import { motion } from "framer-motion";

interface ClipRevealProps {
  children: React.ReactNode;
  delay?: number;
  direction?: "left" | "right" | "top";
}

const clipStart = {
  left:  "inset(0 100% 0 0)",
  right: "inset(0 0 0 100%)",
  top:   "inset(100% 0 0 0)",
};

const clipEnd = "inset(0 0% 0 0)";

export default function ClipReveal({ children, delay = 0, direction = "left" }: ClipRevealProps) {
  return (
    <motion.div
      initial={{ clipPath: clipStart[direction] }}
      whileInView={{ clipPath: clipEnd }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 1.0, delay, ease: [0.77, 0, 0.175, 1] }}
      style={{ width: "100%", height: "100%" }}
    >
      {children}
    </motion.div>
  );
}
