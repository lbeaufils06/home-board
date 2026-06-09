import { describe, expect, it } from "vitest";
import {
  deepLinkDeviceForNavigator,
  isDeepLink,
  isWebUrl,
  normalizeWebUrl,
  resolveHref,
  safeHref,
} from "./deepLink";
import type { BoardLink } from "@/types";

const base: Pick<BoardLink, "url" | "deepLinks"> = {
  url: "https://ha.example.com",
  deepLinks: [{
    url: "homeassistant://navigate/lovelace",
    devices: ["android", "ios"],
  }],
};

describe("deepLinkDeviceForNavigator", () => {
  it.each([
    ["Mozilla/5.0 (Linux; Android 15; Pixel 9)", "Linux armv8l", 5, "android"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", "iPhone", 5, "ios"],
    ["Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)", "iPad", 5, "ios"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", "MacIntel", 5, "ios"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", "MacIntel", 0, "desktop"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Win32", 10, "desktop"],
  ])("%s → %s", (userAgent, platform, maxTouchPoints, device) => {
    expect(deepLinkDeviceForNavigator({ userAgent, platform, maxTouchPoints })).toBe(device);
  });
});

describe("resolveHref", () => {
  it("renvoie le deep link sur un appareil ciblé", () => {
    expect(resolveHref(base, "android")).toBe("homeassistant://navigate/lovelace");
    expect(resolveHref(base, "ios")).toBe("homeassistant://navigate/lovelace");
  });

  it("renvoie l'URL web sur un appareil non ciblé", () => {
    expect(resolveHref(base, "desktop")).toBe("https://ha.example.com");
  });

  it("renvoie l'URL web sans deep link", () => {
    expect(resolveHref({ ...base, deepLinks: [] }, "android")).toBe(
      "https://ha.example.com",
    );
  });

  it("sélectionne le premier deep link correspondant à l'appareil", () => {
    expect(resolveHref({
      ...base,
      deepLinks: [
        { url: "obsidian://desktop", devices: ["desktop"] },
        { url: "obsidian://android", devices: ["android"] },
      ],
    }, "android")).toBe("obsidian://android");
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
