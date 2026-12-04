import { describe, expect, it } from "vitest";

import { DOMAIN_IDS, domains, getDomain } from "./modules";

describe("domain registry", () => {
  it("defines exactly one entry per domain id, in order", () => {
    expect(domains.map((d) => d.id)).toEqual([...DOMAIN_IDS]);
  });

  it("uses unique, single-segment route paths", () => {
    const hrefs = domains.map((d) => d.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of hrefs) {
      expect(href).toMatch(/^\/[a-z-]+$/);
    }
  });

  it("binds every domain to its accent token", () => {
    for (const domain of domains) {
      expect(domain.accentClassName).toBe(`text-domain-${domain.id}`);
    }
  });

  it("tracks delivery state: courses (Phase 02), planner (Phase 03) and exams (Phase 04) in progress, the rest planned", () => {
    expect(getDomain("courses").status).toBe("in-progress");
    expect(getDomain("planner").status).toBe("in-progress");
    expect(getDomain("exams").status).toBe("in-progress");
    expect(getDomain("exams").href).toBe("/examinations");
    for (const id of ["assignments"] as const) {
      expect(getDomain(id).status).toBe("planned");
    }
  });

  it("looks up a domain by id", () => {
    expect(getDomain("exams").name).toBe("Examination Preparation");
  });
});
