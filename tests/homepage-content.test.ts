import { describe, expect, it } from "vitest";
import {
  HOME_CONTENT_DEFAULTS,
  resolveHomepageContent,
} from "../lib/homepage-content";

describe("resolveHomepageContent", () => {
  it("uses defaults when no database section rows exist", () => {
    const resolved = resolveHomepageContent([]);
    const { enabled, ...content } = resolved;

    expect(content).toEqual(HOME_CONTENT_DEFAULTS);
    expect(Object.values(enabled).every(Boolean)).toBe(true);
  });

  it("applies database content while retaining defaults for omitted fields", () => {
    const result = resolveHomepageContent([
      {
        section_key: "hero",
        content: { eyebrow: "A new headline" },
      },
    ]);

    expect(result.hero.eyebrow).toBe("A new headline");
    expect(result.hero.description).toBe(HOME_CONTENT_DEFAULTS.hero.description);
  });

  it("preserves section visibility from the database", () => {
    const result = resolveHomepageContent([
      {
        section_key: "hero",
        is_active: false,
        content: { eyebrow: "Hidden headline" },
      },
    ]);

    expect(result.enabled.hero).toBe(false);
    expect(result.hero.eyebrow).toBe("Hidden headline");
    expect(result.enabled.faq).toBe(true);
  });
});
