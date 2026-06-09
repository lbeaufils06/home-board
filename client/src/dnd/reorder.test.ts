import { describe, expect, it } from "vitest";
import {
  moveCategoryToPage,
  moveLinkToPage,
  reorderCategory,
  reorderLink,
  reorderPage,
} from "@/dnd/reorder";
import type { BoardLink, Category, Page } from "@/types";

// --- Fabriques de fixtures ---------------------------------------------------
const link = (id: string, categoryId: string, position: number): BoardLink => ({
  id, categoryId, title: id, description: null, url: "", domain: null, icon: null, position,
  deepLink: null, deepLinkScope: null,
});
const cat = (id: string, pageId: string, position: number): Category => ({ id, pageId, name: id, position });
const page = (id: string, position: number): Page => ({ id, name: id, position });

const byId = <T extends { id: string }>(items: T[], id: string): T => {
  const found = items.find((item) => item.id === id);
  if (!found) throw new Error(`introuvable: ${id}`);
  return found;
};
// Position de chaque id, pour comparer un ordre attendu d'un coup d'œil.
const positions = (items: { id: string; position: number }[]) =>
  Object.fromEntries(items.map((item) => [item.id, item.position]));

describe("reorderLink", () => {
  it("réordonne dans la même catégorie (déplacement vers la fin)", () => {
    const links = [link("a", "c1", 0), link("b", "c1", 1), link("c", "c1", 2)];
    const result = reorderLink(links, "a", "c1", 2, "c1");

    expect(positions(result.links)).toEqual({ a: 1, b: 0, c: 2 });
    expect(result.changedIds.sort()).toEqual(["a", "b"]);
  });

  it("réordonne dans la même catégorie (déplacement vers le début)", () => {
    const links = [link("a", "c1", 0), link("b", "c1", 1), link("c", "c1", 2)];
    const result = reorderLink(links, "c", "c1", 0, "c1");

    expect(positions(result.links)).toEqual({ a: 1, b: 2, c: 0 });
    expect(result.changedIds.sort()).toEqual(["a", "b", "c"]);
  });

  it("déplace vers une autre catégorie à un index donné", () => {
    const links = [
      link("a", "c1", 0), link("b", "c1", 1),
      link("x", "c2", 0), link("y", "c2", 1),
    ];
    const result = reorderLink(links, "a", "c2", 1, "c1");

    const moved = byId(result.links, "a");
    expect(moved.categoryId).toBe("c2");
    expect(moved.position).toBe(1);
    expect(byId(result.links, "b").position).toBe(0); // c1 recompacté
    expect(positions(result.links.filter((l) => l.categoryId === "c2"))).toEqual({ x: 0, a: 1, y: 2 });
    expect(result.changedIds.sort()).toEqual(["a", "b", "y"]);
  });

  it("déplace en fin d'une autre catégorie quand l'index est null", () => {
    const links = [link("a", "c1", 0), link("x", "c2", 0), link("y", "c2", 1)];
    const result = reorderLink(links, "a", "c2", null, "c1");

    const moved = byId(result.links, "a");
    expect(moved.categoryId).toBe("c2");
    expect(moved.position).toBe(2);
  });

  it("ne fait rien et ne signale aucun changement pour un id inconnu", () => {
    const links = [link("a", "c1", 0)];
    const result = reorderLink(links, "absent", "c1", 0, "c1");

    expect(result.links).toBe(links);
    expect(result.changedIds).toEqual([]);
  });
});

describe("moveLinkToPage", () => {
  it("dépose le lien dans la première catégorie de la page cible", () => {
    const cats = [cat("c1", "p1", 0), cat("c2", "p2", 0)];
    const links = [link("a", "c1", 0), link("b", "c1", 1)];
    const result = moveLinkToPage(links, cats, "a", "p2");

    expect(byId(result.links, "a").categoryId).toBe("c2");
    expect(byId(result.links, "b").position).toBe(0);
  });

  it("ne fait rien si la page cible n'a aucune catégorie", () => {
    const cats = [cat("c1", "p1", 0)];
    const links = [link("a", "c1", 0)];
    const result = moveLinkToPage(links, cats, "a", "p2");

    expect(result.links).toBe(links);
    expect(result.changedIds).toEqual([]);
  });
});

describe("reorderCategory", () => {
  it("réordonne les catégories d'une page", () => {
    const cats = [cat("c1", "p1", 0), cat("c2", "p1", 1), cat("c3", "p1", 2)];
    const result = reorderCategory(cats, "c3", 0, "p1");

    expect(positions(result.categories)).toEqual({ c1: 1, c2: 2, c3: 0 });
    expect(result.changedIds.sort()).toEqual(["c1", "c2", "c3"]);
  });

  it("déplace une catégorie vers la fin", () => {
    const cats = [cat("c1", "p1", 0), cat("c2", "p1", 1), cat("c3", "p1", 2)];
    const result = reorderCategory(cats, "c1", 3, "p1");

    expect(positions(result.categories)).toEqual({ c1: 2, c2: 0, c3: 1 });
    expect(result.changedIds.sort()).toEqual(["c1", "c2", "c3"]);
  });

  it("ne fait rien pour un id absent de la page", () => {
    const cats = [cat("c1", "p1", 0)];
    const result = reorderCategory(cats, "c1", 0, "autre-page");

    expect(result.categories).toBe(cats);
    expect(result.changedIds).toEqual([]);
  });
});

describe("moveCategoryToPage", () => {
  it("déplace la catégorie vers une autre page et recompacte l'origine", () => {
    const cats = [cat("c1", "p1", 0), cat("c2", "p1", 1), cat("d1", "p2", 0)];
    const result = moveCategoryToPage(cats, "c1", "p2");

    const moved = byId(result.categories, "c1");
    expect(moved.pageId).toBe("p2");
    expect(moved.position).toBe(1); // ajoutée après d1
    expect(byId(result.categories, "c2").position).toBe(0); // p1 recompactée
    expect(byId(result.categories, "d1").position).toBe(0); // intacte
    expect(result.changedIds.sort()).toEqual(["c1", "c2"]);
  });

  it("ne fait rien si la catégorie est déjà sur la page cible", () => {
    const cats = [cat("c1", "p1", 0)];
    const result = moveCategoryToPage(cats, "c1", "p1");

    expect(result.categories).toBe(cats);
    expect(result.changedIds).toEqual([]);
  });

  it("ne fait rien pour un id inconnu", () => {
    const cats = [cat("c1", "p1", 0)];
    const result = moveCategoryToPage(cats, "absent", "p2");

    expect(result.categories).toBe(cats);
    expect(result.changedIds).toEqual([]);
  });
});

describe("reorderPage", () => {
  it("réordonne les pages", () => {
    const pages = [page("p1", 0), page("p2", 1), page("p3", 2)];
    const result = reorderPage(pages, "p1", 2);

    expect(positions(result.pages)).toEqual({ p1: 1, p2: 0, p3: 2 });
    expect(result.changedIds.sort()).toEqual(["p1", "p2"]);
  });

  it("ne fait rien pour un id inconnu", () => {
    const pages = [page("p1", 0)];
    const result = reorderPage(pages, "absent", 0);

    expect(result.pages).toBe(pages);
    expect(result.changedIds).toEqual([]);
  });
});
