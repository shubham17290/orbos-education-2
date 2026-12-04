import { describe, expect, it } from "vitest";

import { assertNever, cn } from "./utils";

describe("cn", () => {
  it("joins truthy class names and drops falsy ones", () => {
    const isHidden = false;
    expect(cn("a", isHidden && "b", undefined, null, "c")).toBe("a c");
  });

  it("resolves conflicting Tailwind utilities (last wins)", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
    expect(cn("bg-primary", { "bg-secondary": true })).toBe("bg-secondary");
  });
});

describe("assertNever", () => {
  it("throws when reached at runtime", () => {
    expect(() => assertNever("unexpected" as never)).toThrow(
      'Unhandled value: "unexpected"',
    );
  });
});
