'use client';
// Stay iced cup – drop-in Next.js component.
// Put stay_cup_animated.glb in /public/models/, room-light.bin in /public/lighting/ and stay-cup-scene.js next to this file.
//   <StayCup />                       (fills its parent: give the parent a height)
//   <StayCup background={null} />     (transparent background, shows your section colour / text behind)
// Phones: the cup leans when the phone is tilted, where the browser allows it without asking (Android).
// iPhone / iPad would want a permission pop-up first; we never ask (no button, no pop-up), so there it's drag only.
// Tilt needs the site on https.
// app.nudge({ angle, duration, ease }) gives the cup a small "you can drag me" push (see stay-cup-scene.js).
// Needs:  npm install three

import { useEffect, useRef } from 'react';
import { createStayCup } from './stay-cup-scene';

type Props = {
  src?: string;                    // where the GLB lives in /public
  lighting?: string | null;        // baked lighting file in /public (npm run bake:lighting); null = build it in the browser (slower start)
  background?: string | null;      // colour behind the cup, or null for transparent
  autoReturn?: boolean;            // ease back upright after the user lets go
  coffeeBrightness?: number;       // 1 = as in the model, higher = lighter coffee (default 1.2)
  exposure?: number;               // overall brightness (default 1.1)
  iceReaction?: number;            // how much the ice swings when the cup is moved (0 = off, default 1.4, 2 = wild)
  tilt?: boolean;                  // phones: cup leans with the phone (default true)
  tiltStrength?: number;           // 1 = leans as much as the phone (default 0.7)
  onReady?: (app: App) => void;    // called once the cup has loaded (use it for an entrance animation); app.stats() = pixel ratio + fps
  onDrag?: () => void;             // the visitor really dragged the cup (once per drag, not on a tap)
  className?: string;
  style?: React.CSSProperties;
};

export type App = ReturnType<typeof createStayCup> & {
  nudge: (o?: { angle?: number; duration?: number; ease?: (t: number) => number }) => Promise<boolean>;
  cancelNudge: () => void;
};

export default function StayCup({
  src = '/models/stay_cup_animated.glb',
  lighting = '/lighting/room-light.bin',
  background = '#FCFCE4',
  autoReturn = true,
  coffeeBrightness = 1.2,
  exposure = 1.1,
  iceReaction = 1.4,
  tilt = true,
  tiltStrength = 0.7,
  onReady,
  onDrag,
  className,
  style,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const app = useRef<App | null>(null);
  const ready = useRef(onReady);
  const drag = useRef(onDrag);

  // keep the latest onReady without restarting the scene (updated after render, not during it)
  useEffect(() => { ready.current = onReady; drag.current = onDrag; }, [onReady, onDrag]);

  useEffect(() => {
    if (!box.current) return;
    app.current = createStayCup(box.current, src, {
      background, autoReturn, coffeeBrightness, exposure, iceReaction, tilt, tiltStrength, lighting,
      onReady: () => { if (app.current) ready.current?.(app.current); },
      onDrag: () => drag.current?.(),
    }) as App;
    return () => { app.current?.dispose(); app.current = null; };
  }, [src, lighting, background, autoReturn, coffeeBrightness, exposure, iceReaction, tilt, tiltStrength]);

  return (
    <div className={className} style={{ position: 'relative', width: '100%', height: '100%', ...style }}>
      <div ref={box} style={{ position: 'absolute', inset: 0 }} />
    </div>
  );
}
