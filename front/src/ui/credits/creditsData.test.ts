import { readFileSync } from "node:fs";
import { join } from "node:path";

import { CREDITS_SECTIONS } from "./creditsData";

// front/src/ui/credits -> the repository root
const CREDITS_MD = join(__dirname, "..", "..", "..", "..", "CREDITS.md");

describe("creditsData", () => {
  it("shows every credit line of CREDITS.md, word for word", () => {
    const shown = CREDITS_SECTIONS.flatMap((section) =>
      section.entries.map((entry) => entry.name),
    );
    const required = readFileSync(CREDITS_MD, "utf8")
      .split("\n")
      .flatMap((line) => {
        const match = /^- Crédito: `(.+)`$/.exec(line);
        return match ? [match[1]] : [];
      });

    expect(required.length).toBeGreaterThan(0);
    for (const credit of required) {
      expect(shown).toContain(credit);
    }
  });
});
