import { describe, expect, test } from "vitest";
import { inAppText } from "../../convex/notify";
import { translate, translateServer } from "./i18n";

describe("Arabic translations", () => {
  test("falls back to English when a string has no translation", () => {
    expect(translate("ar", "Something new")).toBe("Something new");
    expect(translate("en", "Showing {n} of {total}", { n: 9, total: 13 })).toBe("Showing 9 of 13");
  });

  test("uses Arabic plural forms", () => {
    expect(translate("ar", "{n} tools", { n: 1 })).toBe("أداة واحدة");
    expect(translate("ar", "{n} tools", { n: 2 })).toBe("أداتان");
    expect(translate("ar", "{n} tools", { n: 5 })).toBe("5 أدوات");
    expect(translate("ar", "{n} tools", { n: 12 })).toBe("12 أداة");
  });

  test("every server notification sentence translates, keeping names and dates", () => {
    for (const event of ["requested", "approved", "declined", "returned"] as const) {
      const { title, body } = inAppText(event, "Ladder", "Lina", "Omar");
      expect(translateServer("ar", title)).not.toBe(title);
      expect(translateServer("ar", `${body} (2026-12-18 to 2026-12-20)`)).toMatch(/\(من 18 \S+ إلى 20 \S+\)$/);
    }
    expect(translateServer("ar", "Omar wants to borrow your Ladder")).toBe("يريد Omar استعارة Ladder");
    expect(translateServer("en", "Omar wants to borrow your Ladder")).toBe("Omar wants to borrow your Ladder");
  });
});
