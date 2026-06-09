import { describe, expect, it } from "vitest";
import {
  deviceForWidth,
  isDeepLink,
  isWebUrl,
  normalizeWebUrl,
  resolveHref,
  safeHref,
} from "./deepLink";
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

describe("normalizeWebUrl", () => {
  it("préfixe https:// quand aucun protocole n'est fourni", () => {
    expect(normalizeWebUrl("example.com")).toBe("https://example.com");
    expect(normalizeWebUrl("subdomain.example.com/path")).toBe("https://subdomain.example.com/path");
  });

  it("conserve un protocole déjà présent", () => {
    expect(normalizeWebUrl("http://example.com")).toBe("http://example.com");
    expect(normalizeWebUrl("https://example.com")).toBe("https://example.com");
    expect(normalizeWebUrl("obsidian://open")).toBe("obsidian://open");
  });
});

describe("isWebUrl", () => {
  it.each(["https://example.com", "http://example.com"])("accepte %s", (url) => {
    expect(isWebUrl(url)).toBe(true);
  });

  it.each(["obsidian://open", "mailto:a@b.co", "tel:+33", "example.com", "not-an-url"])(
    "refuse %s",
    (url) => {
      expect(isWebUrl(url)).toBe(false);
    },
  );
});

describe("isDeepLink", () => {
  it.each(["obsidian://open?vault=Notes", "homeassistant://x", "mailto:a@b.co", "tel:+33612345678"])(
    "accepte %s",
    (url) => {
      expect(isDeepLink(url)).toBe(true);
    },
  );

  it.each([
    "https://example.com",
    "http://example.com",
    "example.com",
    "javascript:alert(1)",
    "data:text/html,x",
  ])("refuse %s", (url) => {
    expect(isDeepLink(url)).toBe(false);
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
