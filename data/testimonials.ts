// Testimonials live in data/testimonials.json and are managed from the /admin
// dashboard. The section stays hidden on the site while the list is empty.
import testimonialData from './testimonials.json'

export type Testimonial = {
  quote: string
  name: string
  role: string // e.g. "Founder, ByZara"
  url?: string // optional: links the role to the project you built
}

export const testimonials: Testimonial[] = testimonialData as Testimonial[]
