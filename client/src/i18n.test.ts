import { describe, expect, it } from "vitest";
import { translate } from "@/i18n";

describe("i18n", () => {
  it("traduit les libellés en français et en anglais", () => {
    expect(translate("fr", "settings")).toBe("Réglages");
    expect(translate("en", "settings")).toBe("Settings");
  });

  it("interpole les variables", () => {
    expect(translate("en", "noResultsText", { query: "music" }))
      .toBe("No link matches “music”.");
  });
});
