/**
 * The stay. preloader (components/layout/Preloader.tsx).
 * Edit the quotes freely: one is picked at random on each visit.
 * Keep them short (one or two lines on a 320px phone), lowercase, warm.
 */
export const preloader = {
  quotes: [
    "hang on, the kettle's almost ready.",
    "good things drip slow.",
    "pull up a chair. we're nearly there.",
    "no rush. that's kind of our thing.",
    "warming up the cups for you.",
  ],
  /** never shorter than this (ms), so the letters get to land */
  minShow: 1100,
  /** stop waiting for fonts / images / the cup here (ms), so the whole thing ends by ~3 s */
  readyCap: 1700,
  /**
   * Every later visit in the same browser (files already cached): the same animation, quicker.
   * speed 0.6 = everything plays in 60% of the time. Ends at about 1.3–1.5 s.
   */
  fast: { minShow: 600, readyCap: 900, speed: 0.6 },
}
