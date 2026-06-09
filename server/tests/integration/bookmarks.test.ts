import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../../src/app";

const SAMPLE = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3 PERSONAL_TOOLBAR_FOLDER="true">Barre de favoris</H3>
    <DL><p>
        <DT><A HREF="https://example.com/" ICON="data:image/png;base64,AAAA" DATA-IMG="https://images.example.com/icon.png?size=128&amp;theme=dark">Example &amp; Co</A>
        <DT><H3>Unraid</H3>
        <DL><p>
            <DT><A HREF="https://unraid.local/dashboard">Dashboard</A>
            <DT><H3>Plugins</H3>
            <DL><p>
                <DT><A HREF="https://unraid.local/plugins">Plugins</A>
            </DL><p>
        </DL><p>
        <DT><A HREF="place:type=6&amp;sort=14">Récents</A>
    </DL><p>
</DL><p>`;

const importHtml = (html: string) =>
  request(app).post("/api/import").set("Content-Type", "text/html").send(html);

describe("POST /api/import", () => {
  it("mappe dossiers → pages/catégories selon la règle des niveaux", async () => {
    const response = await importHtml(SAMPLE);

    expect(response.status).toBe(201);
    // 3 catégories : Divers (lien direct), Unraid (niveau 2), Unraid / Plugins (niveau 3).
    expect(response.body.data).toEqual({ pages: 1, categories: 3, links: 3, skipped: 0 });

    const categories = (await request(app).get("/api/categories")).body.data as {
      id: string; name: string;
    }[];
    expect(categories.map((c) => c.name).sort()).toEqual(["Divers", "Unraid", "Unraid / Plugins"]);

    const pages = (await request(app).get("/api/pages")).body.data as { name: string }[];
    expect(pages.map((p) => p.name)).toEqual(["Barre de favoris"]);
  });

  it("importe data-img, ignore la favicon base64 et déduit le domaine", async () => {
    await importHtml(SAMPLE);
    const links = (await request(app).get("/api/links")).body.data as {
      title: string; url: string; domain: string | null; icon: string | null;
    }[];

    const example = links.find((l) => l.url === "https://example.com/")!;
    expect(example.title).toBe("Example & Co"); // entité HTML décodée
    expect(example.domain).toBe("example.com");
    expect(example.icon).toBe("https://images.example.com/icon.png?size=128&theme=dark");
  });

  it("importe un logo base64 via data-img comme icône de la card", async () => {
    const base64 = "data:image/webp;base64,UklGRhYAAABXRUJQ";
    await importHtml(
      `<DL><p><DT><A HREF="https://logo.test/" DATA-IMG="${base64}">Logo</A></DL><p>`,
    );
    const links = (await request(app).get("/api/links")).body.data as {
      url: string; icon: string | null;
    }[];

    expect(links.find((l) => l.url === "https://logo.test/")!.icon).toBe(base64);
  });

  it("importe la description depuis les parenthèses du titre", async () => {
    await importHtml(
      `<DL><p><DT><A HREF="https://p.test/">titre (ma description)</A></DL><p>`,
    );
    const links = (await request(app).get("/api/links")).body.data as {
      url: string; title: string; description: string | null;
    }[];

    const link = links.find((l) => l.url === "https://p.test/")!;
    expect(link.title).toBe("Titre");
    expect(link.description).toBe("Ma description");
  });

  it("importe un deep link et ses plateformes depuis les attributs data", async () => {
    await importHtml(
      `<DL><p><DT><A HREF="https://ha.test/"
        DATA-DEEPLINK="homeassistant://navigate/lovelace"
        DATA-DEEPLINK-DEVICE="android,ios">Home Assistant</A></DL><p>`,
    );
    const links = (await request(app).get("/api/links")).body.data as {
      url: string; deepLinks: { url: string; devices: string[] }[];
    }[];

    const link = links.find((item) => item.url === "https://ha.test/")!;
    expect(link.deepLinks).toEqual([{
      url: "homeassistant://navigate/lovelace",
      devices: ["android", "ios"],
    }]);
  });

  it("ignore les entrées non http(s)", async () => {
    await importHtml(SAMPLE);
    const links = (await request(app).get("/api/links")).body.data as { url: string }[];
    expect(links.some((l) => l.url.startsWith("place:"))).toBe(false);
  });

  it("refuse un corps vide", async () => {
    const response = await importHtml("   ");
    expect(response.status).toBe(400);
  });
});

describe("GET /api/export", () => {
  it("produit un fichier téléchargeable au format Netscape", async () => {
    await importHtml(SAMPLE);
    const response = await request(app).get("/api/export");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.headers["content-disposition"]).toContain("attachment");
    expect(response.text).toContain("<!DOCTYPE NETSCAPE-Bookmark-file-1>");
    expect(response.text).toContain("<H3>Barre de favoris</H3>");
    // « Unraid / Plugins » ré-éclaté en dossiers imbriqués.
    expect(response.text).toContain("<H3>Plugins</H3>");
    expect(response.text).not.toContain("data:image/");
    expect(response.text).not.toContain(" ICON=");
    expect(response.text).toContain(
      'data-img="https://images.example.com/icon.png?size=128&amp;theme=dark"',
    );
  });

  it("conserve un logo base64 (data-img) à l'export", async () => {
    const base64 = "data:image/webp;base64,UklGRhYAAABXRUJQ";
    await importHtml(
      `<DL><p><DT><A HREF="https://logo.test/" DATA-IMG="${base64}">Logo</A></DL><p>`,
    );
    const exported = (await request(app).get("/api/export")).text;

    expect(exported).toContain(`data-img="${base64}"`);
  });

  it("exporte la description entre parenthèses dans le titre, sans data-desc", async () => {
    await importHtml(
      `<DL><p><DT><A HREF="https://p.test/">Titre (Ma description)</A></DL><p>`,
    );
    const exported = (await request(app).get("/api/export")).text;

    expect(exported).toContain(">Titre (Ma description)</A>");
    expect(exported).not.toContain("data-desc");
  });

  it("exporte le deep link et ses plateformes dans les attributs data", async () => {
    await importHtml(
      `<DL><p><DT><A HREF="https://ha.test/"
        DATA-DEEPLINK="homeassistant://navigate/lovelace"
        DATA-DEEPLINK-DEVICE="android,ios">Home Assistant</A></DL><p>`,
    );
    const exported = (await request(app).get("/api/export")).text;

    expect(exported).toContain(
      'data-deeplink="homeassistant://navigate/lovelace"',
    );
    expect(exported).toContain('data-deeplink-device="android,ios"');
  });

  it("conserve plusieurs deep links pendant un aller-retour", async () => {
    await importHtml(
      `<DL><p><DT><A HREF="https://ha.test/"
        DATA-DEEPLINK="[&quot;homeassistant://android&quot;,&quot;homeassistant://ios&quot;]"
        DATA-DEEPLINK-DEVICE="[[&quot;android&quot;],[&quot;ios&quot;]]">Home Assistant</A></DL><p>`,
    );
    const exported = (await request(app).get("/api/export")).text;

    expect(exported).toContain(
      'data-deeplink="[&quot;homeassistant://android&quot;,&quot;homeassistant://ios&quot;]"',
    );
    expect(exported).toContain(
      'data-deeplink-device="[[&quot;android&quot;],[&quot;ios&quot;]]"',
    );
  });

  it("fait un aller-retour fidèle (ré-import sans doublon)", async () => {
    await importHtml(SAMPLE);
    const exported = (await request(app).get("/api/export")).text;

    const response = await importHtml(exported);
    expect(response.body.data).toEqual({ pages: 0, categories: 0, links: 0, skipped: 3 });
  });
});
