import { describe, expect, it } from "vitest";
import { parseBookmarks } from "../../src/bookmarks/parse";

describe("parseBookmarks", () => {
  it("restitue le chemin de dossiers de chaque favori", () => {
    const html = `<DL><p>
      <DT><H3>Niveau1</H3>
      <DL><p>
        <DT><A HREF="https://a.test/">A</A>
        <DT><H3>Niveau2</H3>
        <DL><p>
          <DT><A HREF="https://b.test/">B</A>
        </DL><p>
      </DL><p>
    </DL><p>`;

    expect(parseBookmarks(html)).toEqual([
      { path: ["Niveau1"], title: "A", url: "https://a.test/", icon: null },
      { path: ["Niveau1", "Niveau2"], title: "B", url: "https://b.test/", icon: null },
    ]);
  });

  it("ne retient l'icône que si c'est une data:image", () => {
    const html = `<DL><p>
      <DT><A HREF="https://a.test/" ICON="data:image/png;base64,ZZ">A</A>
      <DT><A HREF="https://b.test/" ICON="https://b.test/favicon.ico">B</A>
    </DL><p>`;

    const [a, b] = parseBookmarks(html);
    expect(a.icon).toBe("data:image/png;base64,ZZ");
    expect(b.icon).toBeNull();
  });

  it("décode les entités HTML des titres", () => {
    const html = `<DL><p><DT><A HREF="https://a.test/">Tom &amp; Jerry &lt;3</A></DL><p>`;
    expect(parseBookmarks(html)[0].title).toBe("Tom & Jerry <3");
  });
});
