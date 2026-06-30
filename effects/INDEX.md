# Effects Library — Master Catalogue

Reusable effect components for Studio Experiences projects. Import from `@/effects/<category>/<ComponentName>`.

---

## Cursor

### CustomCursor

| | |
|---|---|
| **File** | `effects/cursor/CustomCursor.tsx` |
| **What it does** | Replaces the native cursor with a two-part gold cursor — a snappy inner dot and a lagging outer circle that expands on interactive elements. |
| **Dependencies** | `framer-motion` |
| **Best for** | Any desktop-first luxury or editorial project where the cursor is part of the brand identity. Mount once in root layout. |

**Props**

None.

**Example**

```tsx
import CustomCursor from "@/effects/cursor/CustomCursor";

<CustomCursor />
```

> Automatically hidden on touch devices (`pointer: coarse`). Mount at layout level, outside any scrollable container.

---

### MagneticButton

| | |
|---|---|
| **File** | `effects/cursor/MagneticButton.tsx` |
| **What it does** | Wraps any element with a magnetic pull effect — the content shifts toward the cursor as it hovers nearby. |
| **Dependencies** | `framer-motion` |
| **Best for** | CTAs, nav links, icon buttons — any interactive element that benefits from a tactile, high-end feel. |

**Props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `React.ReactNode` | — | The element to magnetise |
| `strength` | `number` | `0.3` | How far the element shifts toward the cursor (multiplier on pixel distance from center) |
| `className` | `string` | `undefined` | Class applied to the wrapper `motion.div` |

**Example**

```tsx
import MagneticButton from "@/effects/cursor/MagneticButton";

<MagneticButton strength={0.4}>
  <button>RSVP Now</button>
</MagneticButton>
```

> No-op on touch devices. Wraps children in an `inline-block` `motion.div` — account for this in flex/grid layouts.

---

### CursorGlow

| | |
|---|---|
| **File** | `effects/cursor/CursorGlow.tsx` |
| **What it does** | Tracks the mouse position within any element marked `.glow-section` and exposes `--mouse-x` / `--mouse-y` CSS custom properties, enabling CSS radial-gradient glow effects. |
| **Dependencies** | None (vanilla DOM) |
| **Best for** | Dark-background sections where a subtle spotlight follows the cursor — hero panels, feature cards, gallery overlays. |

**Props**

None.

**Example**

```tsx
import CursorGlow from "@/effects/cursor/CursorGlow";

// Mount once in layout:
<CursorGlow />

// Then in CSS, target .glow-section:
// background: radial-gradient(circle at var(--mouse-x) var(--mouse-y), rgba(201,168,76,0.08) 0%, transparent 60%);
```

> Renders `null`. Mark target sections with the `glow-section` class. Effect is disabled on touch devices.

---

## Scroll

> No scroll effect components have been added yet. Planned: `HorizontalGallery`, `PinnedTimeline`, and parallax wrappers.

---

## Reveal

### Reveal

| | |
|---|---|
| **File** | `effects/reveal/Reveal.tsx` |
| **What it does** | Fades and slides children into view as they enter the viewport — the workhorse entrance animation for body content. |
| **Dependencies** | `framer-motion` |
| **Best for** | Text blocks, cards, section content, any element that should animate in on scroll. |

**Props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `React.ReactNode` | — | Content to reveal |
| `delay` | `number` | `0` | Animation delay in seconds |
| `direction` | `"up" \| "left" \| "right"` | `"up"` | Slide direction on enter |
| `className` | `string` | `undefined` | Class applied to the wrapper `motion.div` |

**Example**

```tsx
import Reveal from "@/effects/reveal/Reveal";

<Reveal delay={0.2} direction="up">
  <p>This text fades and rises into view.</p>
</Reveal>
```

> Triggers once (`viewport={{ once: true }}`). Start is deferred until element is 80px inside the viewport.

---

### ClipReveal

| | |
|---|---|
| **File** | `effects/reveal/ClipReveal.tsx` |
| **What it does** | Wipes children into view with a `clip-path` animation — content is hidden behind a mask that retracts from a chosen edge as the element scrolls in. |
| **Dependencies** | `framer-motion` |
| **Best for** | Images, large type, hero assets — any element where a clean wipe is more dramatic than a fade. |

**Props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `React.ReactNode` | — | Content to reveal |
| `delay` | `number` | `0` | Animation delay in seconds |
| `direction` | `"left" \| "right" \| "top"` | `"left"` | The edge the mask retracts from |

**Example**

```tsx
import ClipReveal from "@/effects/reveal/ClipReveal";

<ClipReveal direction="left" delay={0.1}>
  <img src="/hero.jpg" alt="Venue" />
</ClipReveal>
```

> Wraps children in a `width: 100%; height: 100%` div — the parent must constrain dimensions. Triggers once.

---

## Three

### ParticleField

| | |
|---|---|
| **File** | `effects/three/ParticleField.tsx` |
| **What it does** | Renders 600 gold particles in a 3D canvas that lazily follow the cursor and slowly rotate — creates an ambient depth layer behind hero content. |
| **Dependencies** | `@react-three/fiber`, `three` |
| **Best for** | Hero sections with dark backgrounds where atmospheric depth is needed without heavy video assets. |

**Props**

None.

**Example**

```tsx
import ParticleField from "@/effects/three/ParticleField";

<div style={{ position: "relative" }}>
  <ParticleField />
  <h1>Hero Headline</h1>
</div>
```

> The canvas is `position: absolute; inset: 0; pointer-events: none` — the parent must be `position: relative` with explicit dimensions. Disabled on touch devices. The `"use client"` directive is required in the consuming file or via the component itself.

---

## Transition

### PageTransition

| | |
|---|---|
| **File** | `effects/transition/PageTransition.tsx` |
| **What it does** | Wraps page content in an `AnimatePresence` block that fades the entire page out before a route change and fades the new page in. |
| **Dependencies** | `framer-motion`, `next/navigation` |
| **Best for** | Any multi-page Next.js app where an instant hard-cut between routes feels jarring. Use as the innermost layout wrapper. |

**Props**

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` | `React.ReactNode` | — | Page content (typically `{children}` from the root layout) |

**Example**

```tsx
import PageTransition from "@/effects/transition/PageTransition";

<PageTransition>{children}</PageTransition>
```

> Keyed by `usePathname()` — re-mounts on every route change. Pair with `TransitionCurtain` for a layered entrance/exit.

---

### TransitionCurtain

| | |
|---|---|
| **File** | `effects/transition/TransitionCurtain.tsx` |
| **What it does** | Slides a full-screen dark panel across the viewport between route changes — sweeps in from the left, holds while the new page loads, then exits to the right. Displays a gold monogram at the midpoint. |
| **Dependencies** | `framer-motion`, `next/navigation` |
| **Best for** | Luxury and editorial sites where a branded wipe is more appropriate than a bare fade. Mount once at root layout level. |

**Props**

None.

**Example**

```tsx
import TransitionCurtain from "@/effects/transition/TransitionCurtain";

// In root layout, before SmoothScroll:
<TransitionCurtain />
```

> Renders `position: fixed` at `z-index: 200`. No interaction with page scroll. Triggers only on pathname changes, not on initial load.
