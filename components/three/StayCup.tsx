'use client';
// Stay iced cup – drop-in Next.js component.
// Put stay_cup_animated.glb in /public/models/, room-light.bin in /public/lighting/ and stay-cup-scene.js next to this file.
//   <StayCup />                       (fills its parent: give the parent a height)
//   <StayCup background={null} />     (transparent background, shows your section colour / text behind)
// Phones: the cup leans when the phone is tilted. Android starts by itself; iPhone needs one tap,
// so a small "tap to tilt the cup" button appears on iPhone only. Tilt needs the site on https.
// Needs:  npm install three

import { useEffect, useRef, useState } from 'react';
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
  tiltLabel?: string;              // text on the iPhone tilt button
  onReady?: (app: App) => void;    // called once the cup has loaded (use it for an entrance animation); app.stats() = pixel ratio + fps
  className?: string;
  style?: React.CSSProperties;
  tiltButtonClassName?: string;    // style the iPhone tilt button your own way
};

export type App = ReturnType<typeof createStayCup> & { enableTilt: () => Promise<boolean> };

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
  tiltLabel = 'tap to tilt the cup',
  onReady,
  className,
  style,
  tiltButtonClassName,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const app = useRef<App | null>(null);
  const ready = useRef(onReady);
  const [askTilt, setAskTilt] = useState(false);

  // keep the latest onReady without restarting the scene (updated after render, not during it)
  useEffect(() => { ready.current = onReady; }, [onReady]);

  useEffect(() => {
    if (!box.current) return;
    app.current = createStayCup(box.current, src, {
      background, autoReturn, coffeeBrightness, exposure, iceReaction, tilt, tiltStrength, lighting,
      onReady: () => { if (app.current) ready.current?.(app.current); },
      onTiltNeedsTap: () => setAskTilt(true),        // only happens on iPhone / iPad
    }) as App;
    return () => { app.current?.dispose(); app.current = null; setAskTilt(false); };
  }, [src, lighting, background, autoReturn, coffeeBrightness, exposure, iceReaction, tilt, tiltStrength]);

  return (
    <div className={className} style={{ position: 'relative', width: '100%', height: '100%', ...style }}>
      <div ref={box} style={{ position: 'absolute', inset: 0 }} />
      {askTilt && (
        <button
          type="button"
          className={tiltButtonClassName}
          onClick={async () => { if (await app.current?.enableTilt()) setAskTilt(false); }}
          style={tiltButtonClassName ? undefined : {
            position: 'absolute', left: '50%', bottom: 8, transform: 'translateX(-50%)',
            padding: '6px 14px', borderRadius: 999, border: '1px solid #3A1914',
            background: '#FCFCE4', color: '#3A1914', font: 'inherit', fontSize: 13, cursor: 'pointer',
          }}
        >
          {tiltLabel}
        </button>
      )}
    </div>
  );
}
