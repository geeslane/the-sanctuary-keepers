import type { Tables } from "@/integrations/supabase/types";

export const TESTIMONIALS_CHANGED = "ministry-testimonials-changed";

export type Testimonial = Tables<"testimonials">;
export type TestimonialStatus = "pending" | "published" | "declined";

export function testimonialStatusLabel(status: string) {
  if (status === "published") return "On the website";
  if (status === "declined") return "Not added";
  return "Waiting";
}
