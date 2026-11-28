'use client';
// Stay iced cup – drop-in Next.js component.
// Put stay_cup_animated.glb in /public/models/ and stay-cup-scene.js next to this file.
//   <StayCup />                       (fills its parent: give the parent a height)
//   <StayCup background={null} />     (transparent background, shows your section colour)
// Needs:  npm install three

import { useEffect, useRef } from 'react';
import { createStayCup } from './stay-cup-scene';

type Props = {
  src?: string;                    // where the GLB lives in /public
  background?: string | null;      // colour behind the cup, or null for transparent
  autoReturn?: boolean;            // ease back upright after the user lets go
  coffeeBrightness?: number;       // 1 = as in the model, higher = lighter coffee (default 1.2)
  exposure?: number;               // overall brightness (default 1.1)
  iceReaction?: number;            // how much the ice swings when the cup is moved (0 = off, default 1.4, 2 = wild)
  className?: string;
  style?: React.CSSProperties;
};

export default function StayCup({
  src = '/models/stay_cup_animated.glb',
  background = '#FCFCE4',
  autoReturn = true,
  coffeeBrightness = 1.2,
  exposure = 1.1,
  iceReaction = 1.4,
  className,
  style,
}: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!box.current) return;
    const app = createStayCup(box.current, src, { background, autoReturn, coffeeBrightness, exposure, iceReaction });
    return () => app.dispose();          // clean up when the section unmounts
  }, [src, background, autoReturn, coffeeBrightness, exposure, iceReaction]);

  return <div ref={box} className={className} style={{ width: '100%', height: '100%', ...style }} />;
}
