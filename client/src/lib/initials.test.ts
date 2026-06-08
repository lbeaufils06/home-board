import { describe, expect, it } from "vitest";
import { initials } from "@/lib/initials";

describe("initials", () => {
  it("ignore la ponctuation et les symboles", () => {
    expect(initials("# Gitea @ Serveur")).toBe("GS");
    expect(initials("!home-board")).toBe("HB");
    expect(initials("🚀 NAS")).toBe("NA");
  });

  it("conserve les lettres accentuées et les chiffres", () => {
    expect(initials("École numérique")).toBe("ÉN");
    expect(initials("7-Zip")).toBe("7Z");
  });

  it("utilise un point d'interrogation sans caractère exploitable", () => {
    expect(initials("!@#$")).toBe("?");
  });
});
