import type { ClientConfig } from "@/lib/types"

// Copy this file to client-config.ts and fill in the client's details
const config: ClientConfig = {
  meta: {
    projectName: "client-wedding-2025",
    service: "wedding",
    theme: "black-gold",
    language: "en"
  },
  couple: {
    name1: "Sophia",
    name2: "Alexander",
    monogram: "S & A"
  },
  event: {
    date: "2025-09-14",
    time: "6:00 PM",
    timezone: "Africa/Cairo",
    title: "Wedding Celebration",
    verse: "Two souls, one journey.",
    eyebrow: "You are invited to celebrate"
  },
  venue: {
    name: "The Grand Ballroom",
    address: "123 Nile Corniche, Cairo, Egypt",
    mapsUrl: "https://maps.google.com/?q=...",
    dressCode: "Black Tie"
  },
  story: [
    {
      year: "2021",
      title: "First Meeting",
      desc: "A chance encounter that changed everything.",
      side: "left"
    },
    {
      year: "2023",
      title: "The Proposal",
      desc: "Under the stars in Santorini.",
      side: "right"
    }
  ],
  gallery: [
    "/assets/gallery/01.jpg",
    "/assets/gallery/02.jpg",
    "/assets/gallery/03.jpg"
  ],
  music: {
    enabled: true,
    file: "/assets/music/theme.mp3",
    label: "Perfect — Ed Sheeran"
  },
  rsvp: {
    enabled: true,
    deadline: "2025-08-01",
    endpoint: process.env.NEXT_PUBLIC_FORMSPREE_ID
  },
  hero: {
    imageDesktop: "/assets/hero-desktop.jpg",
    imageMobile: "/assets/hero-mobile.jpg",
    overlayOpacity: 0.4
  },
  effects: {
    particles: true,
    horizontalGallery: true,
    pinnedTimeline: true,
    customCursor: true,
    cursorGlow: false,
    pageTransition: true,
    scrollFrameAnimation: false
  }
}

export default config
