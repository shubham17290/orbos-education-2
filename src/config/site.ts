import { publicEnv } from "@/lib/env";

/** Static application metadata. */
export const siteConfig = {
  name: "Orb Education",
  shortName: "Orb Edu",
  description:
    "Education & Learning Management for Orb OS — courses, study schedules, exam preparation and assignment tracking.",
  url: publicEnv.NEXT_PUBLIC_APP_URL,
  /** Position of this module inside the Orb OS ecosystem. */
  orb: {
    project: "Project 02 — Education & Career Development System",
    module: "Module 01 — Education & Learning Management",
  },
} as const;

export type SiteConfig = typeof siteConfig;
