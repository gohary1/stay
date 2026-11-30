import { reviews, reviewsSection } from "@/content/reviews"
import { Heading } from "@/components/ui/Typography"
import { Button } from "@/components/ui/Button"
import { ReviewRows } from "./ReviewRows"

// Placeholder reviews must never ship: a production build with any placeholder review shows
// only the heading and the button. In development the cards show, with a small tag.
const hasPlaceholders = reviews.some((r) => r.placeholder)
const isProduction = process.env.NODE_ENV === "production"
const showCards = reviews.length > 0 && !(isProduction && hasPlaceholders)

/** "tell us about your first cup." — two rows of review cards drifting in opposite directions. */
export function Reviews() {
  const { id, title, cta, placeholderTag } = reviewsSection
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="reviews">
      <Heading className="reviews__title">
        <span id={`${id}-title`}>{title}</span>
      </Heading>

      {showCards && hasPlaceholders && <p className="reviews__tag">{placeholderTag}</p>}
      {showCards && <ReviewRows reviews={reviews} />}

      <div className="reviews__cta">
        <Button href={cta.href} external variant="on-dark">
          {cta.label}
        </Button>
      </div>
    </section>
  )
}
