import { describe, expect, it } from "vitest";
import { deviceForWidth, resolveHref, safeHref } from "./deepLink";
import type { BoardLink } from "@/types";

const base: Pick<BoardLink, "url" | "deepLink" | "deepLinkScope"> = {
  url: "https://ha.example.com",
  deepLink: "homeassistant://navigate/lovelace",
  deepLinkScope: ["mobile", "tablet"],
};

describe("deviceForWidth", () => {
  it.each([
    [320, "mobile"],
    [520, "mobile"],
    [521, "tablet"],
    [1060, "tablet"],
    [1061, "desktop"],
    [1920, "desktop"],
  ])("largeur %s → %s", (width, device) => {
    expect(deviceForWidth(width)).toBe(device);
  });
});

describe("resolveHref", () => {
  it("renvoie le deep link sur un appareil ciblé", () => {
    expect(resolveHref(base, "mobile")).toBe("homeassistant://navigate/lovelace");
    expect(resolveHref(base, "tablet")).toBe("homeassistant://navigate/lovelace");
  });

  it("renvoie l'URL web sur un appareil non ciblé", () => {
    expect(resolveHref(base, "desktop")).toBe("https://ha.example.com");
  });

  it("renvoie l'URL web sans deep link", () => {
    expect(resolveHref({ ...base, deepLink: null, deepLinkScope: null }, "mobile")).toBe(
      "https://ha.example.com",
    );
  });

  it("renvoie l'URL web si le scope est vide", () => {
    expect(resolveHref({ ...base, deepLinkScope: [] }, "mobile")).toBe("https://ha.example.com");
  });
});

describe("safeHref", () => {
  it("laisse passer les schémas légitimes", () => {
    expect(safeHref("https://example.com")).toBe("https://example.com");
    expect(safeHref("obsidian://open")).toBe("obsidian://open");
  });

  it("neutralise les schémas dangereux", () => {
    expect(safeHref("javascript:alert(1)")).toBeUndefined();
    expect(safeHref("java\tscript:alert(1)")).toBeUndefined();
    expect(safeHref("data:text/html,<script>")).toBeUndefined();
  });
});
