"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";

function Particles() {
  const count = 600;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3]     = (Math.random() - 0.5) * 8;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 8;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 3;
    }
    return arr;
  }, []);

  const meshRef = useRef<THREE.Points>(null);
  const mouse  = useRef({ x: 0, y: 0 });
  const target = useRef({ x: 0, y: 0 });

  useEffect(() => {
    function onMove(e: MouseEvent) {
      mouse.current = {
        x:  (e.clientX / window.innerWidth  - 0.5) * 4,
        y: -(e.clientY / window.innerHeight - 0.5) * 4,
      };
    }
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useFrame(() => {
    if (!meshRef.current) return;
    target.current.x += (mouse.current.x - target.current.x) * 0.08;
    target.current.y += (mouse.current.y - target.current.y) * 0.08;
    meshRef.current.position.x = target.current.x;
    meshRef.current.position.y = target.current.y;
    meshRef.current.rotation.y += 0.0004;
    meshRef.current.rotation.x += 0.0001;
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
  attach="attributes-position"
  args={[positions, 3]}
/>
      </bufferGeometry>
      <pointsMaterial color="#C9A84C" size={0.02} transparent opacity={0.7} sizeAttenuation />
    </points>
  );
}

export default function ParticleField() {
  if (typeof window !== "undefined" && window.matchMedia("(pointer:coarse)").matches) return null;

  return (
    <Canvas
      style={{ position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none" }}
      gl={{ alpha: true, antialias: false }}
      camera={{ position: [0, 0, 5], fov: 60 }}
    >
      <Particles />
    </Canvas>
  );
}
