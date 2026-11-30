export const heroSlides = [
  {
    src: "/hero-banner.jpg",
    alt: "An empty wooden sanctuary with pews and soft natural light",
    position: "center center",
    kicker: "",
    headline: "TSK, We Keep The Sanctuary.",
    durationMs: 4000,
  },
  {
    src: "/hero-slider.jpg",
    alt: "Youth and adults embracing in fellowship in the sanctuary",
    position: "center 30%",
    kicker: "Our Vision",
    headline: "",
    durationMs: 8000,
  },
] as const;

export const images = {
  hero: heroSlides[0].src,
  bible: "https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=1200&q=80",
  aid: "https://images.pexels.com/photos/9090903/pexels-photo-9090903.jpeg?auto=compress&cs=tinysrgb&w=1200",
  worship: "https://images.unsplash.com/photo-1501612780327-45045538702b?auto=format&fit=crop&w=1200&q=80",
  help: "https://images.pexels.com/photos/6860385/pexels-photo-6860385.jpeg?auto=compress&cs=tinysrgb&w=1200",
  sanctuary: "https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=1200&q=80",
  whoWeAre: "/who-we-are.jpg",
} as const;

export const imageAlt = {
  hero: heroSlides[0].alt,
  bible: "An open Bible resting in soft natural light",
  aid: "Volunteers in Lagos packing food boxes for families in their community",
  worship: "People gathered in worship and song",
  help: "Black men and women holding hands in prayer around open Bibles",
  sanctuary: "Sunlight entering a peaceful church sanctuary",
  whoWeAre: "A family gathered closely together, smiling and embracing",
} as const;
