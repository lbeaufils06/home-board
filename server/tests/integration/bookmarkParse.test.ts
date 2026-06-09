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
      { path: ["Niveau1"], title: "A", url: "https://a.test/", image: null, description: null, deepLinks: [] },
      { path: ["Niveau1", "Niveau2"], title: "B", url: "https://b.test/", image: null, description: null, deepLinks: [] },
    ]);
  });

  it("extrait la description de la première parenthèse et nettoie le titre", () => {
    const html = `<DL><p>
      <DT><A HREF="https://a.test/">Titre (Description) (Autre)</A>
      <DT><A HREF="https://b.test/">Simple</A>
    </DL><p>`;

    const [a, b] = parseBookmarks(html);
    expect(a.title).toBe("Titre");
    expect(a.description).toBe("Description");
    expect(b.title).toBe("Simple");
    expect(b.description).toBeNull();
  });

  it("met une majuscule en début de titre et de description", () => {
    const html = `<DL><p><DT><A HREF="https://a.test/">titre (description)</A></DL><p>`;
    const [a] = parseBookmarks(html);
    expect(a.title).toBe("Titre");
    expect(a.description).toBe("Description");
  });

  it("ignore ICON mais conserve une URL ou une image base64 en data-img", () => {
    const html = `<DL><p>
      <DT><A HREF="https://a.test/" ICON="data:image/png;base64,ZZ">A</A>
      <DT><A HREF="https://b.test/" DATA-IMG="https://img.test/b.png?x=1&amp;y=2">B</A>
      <DT><A HREF="https://c.test/" DATA-IMG="data:image/png;base64,ZZ">C</A>
    </DL><p>`;

    const [a, b, c] = parseBookmarks(html);
    expect(a.image).toBeNull();
    expect(b.image).toBe("https://img.test/b.png?x=1&y=2");
    // data-img base64 (logo personnalisé) repris tel quel comme icône.
    expect(c.image).toBe("data:image/png;base64,ZZ");
  });

  it("décode les entités HTML des titres", () => {
    const html = `<DL><p><DT><A HREF="https://a.test/">Tom &amp; Jerry &lt;3</A></DL><p>`;
    expect(parseBookmarks(html)[0].title).toBe("Tom & Jerry <3");
  });

  it("importe le deep link et ses plateformes", () => {
    const html = `<DL><p><DT><A HREF="https://ha.test/"
      DATA-DEEPLINK="homeassistant://navigate/lovelace?tab=1&amp;mode=panel"
      DATA-DEEPLINK-DEVICE="android, ios,android">Home Assistant</A></DL><p>`;

    const [bookmark] = parseBookmarks(html);
    expect(bookmark.deepLinks).toEqual([{
      url: "homeassistant://navigate/lovelace?tab=1&mode=panel",
      devices: ["android", "ios"],
    }]);
  });

  it("importe plusieurs deep links depuis les tableaux JSON", () => {
    const html = `<DL><p><DT><A HREF="https://ha.test/"
      DATA-DEEPLINK="[&quot;homeassistant://android&quot;,&quot;homeassistant://ios&quot;]"
      DATA-DEEPLINK-DEVICE="[[&quot;android&quot;],[&quot;ios&quot;]]">Home Assistant</A></DL><p>`;

    expect(parseBookmarks(html)[0].deepLinks).toEqual([
      { url: "homeassistant://android", devices: ["android"] },
      { url: "homeassistant://ios", devices: ["ios"] },
    ]);
  });

  it.each([
    ['DATA-DEEPLINK="https://ha.test/app" DATA-DEEPLINK-DEVICE="android"'],
    ['DATA-DEEPLINK="javascript:alert(1)" DATA-DEEPLINK-DEVICE="android"'],
    ['DATA-DEEPLINK="homeassistant://open" DATA-DEEPLINK-DEVICE="mobile"'],
    ['DATA-DEEPLINK="homeassistant://open"'],
  ])("ignore un deep link incomplet ou invalide : %s", (attributes) => {
    const [bookmark] = parseBookmarks(
      `<DL><p><DT><A HREF="https://ha.test/" ${attributes}>Home Assistant</A></DL><p>`,
    );

    expect(bookmark.deepLinks).toEqual([]);
  });
});
