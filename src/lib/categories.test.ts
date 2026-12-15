import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_CATEGORIES, INBOX_ID } from "../data/taxonomy";
import type { Item } from "../data/types";
import { parseBackup, buildBackup } from "./backup";
import { hasOwnMap } from "./places";
import {
  addCategory,
  addItem,
  categoriesOf,
  categoryById,
  deleteCategory,
  getState,
  importBackup,
  moveCategory,
  removeSamples,
  resetCategories,
  updateCategory,
} from "./store";

const names = () => categoriesOf(getState()).map((c) => c.name);
const ids = () => categoriesOf(getState()).map((c) => c.id);

const card = (id: string, categoryId: string): Item => ({
  id,
  url: `https://example.com/${id}`,
  source: "otro",
  createdAt: "2026-10-01T10:00:00Z",
  title: id,
  categoryId,
  subcategory: "Something",
  tags: [],
  done: false,
  status: "listo",
  details: {},
});

describe("user-managed categories", () => {
  beforeEach(() => {
    removeSamples();
    resetCategories();
    for (const c of categoriesOf(getState()).filter((c) => !DEFAULT_CATEGORIES.some((d) => d.id === c.id))) deleteCategory(c.id);
  });

  it("starts with the built-in categories", () => {
    expect(ids()).toEqual(DEFAULT_CATEGORIES.map((c) => c.id));
  });

  it("creates your own category with a color and a style", () => {
    const id = addCategory("Date night", { color: "wish", view: "restaurantes" })!;
    const cat = categoryById(getState(), id);
    expect(cat).toMatchObject({ name: "Date night", color: "wish", view: "restaurantes" });
    expect(ids().at(-1)).toBe(id);
  });

  it("a style with a map gives the category a map; changing it back removes it", () => {
    const id = addCategory("Hikes", { view: "destinos" })!;
    expect(hasOwnMap(id)).toBe(true);
    updateCategory(id, { view: "lista" });
    expect(hasOwnMap(id)).toBe(false);
  });

  it("renames and restyles a built-in category, and restores it", () => {
    updateCategory("restaurantes", { name: "Food spots", color: "wish", view: "lista" });
    expect(categoryById(getState(), "restaurantes")).toMatchObject({ name: "Food spots", color: "wish", view: "lista" });
    expect(hasOwnMap("restaurantes")).toBe(false);
    resetCategories();
    expect(categoryById(getState(), "restaurantes")).toMatchObject({ name: "Restaurants", view: "restaurantes" });
    expect(hasOwnMap("restaurantes")).toBe(true);
  });

  it("an empty name or unknown color/style is ignored", () => {
    updateCategory("recetas", { name: "   ", color: "nope", view: "nope" as never });
    expect(categoryById(getState(), "recetas").name).toBe("Recipes");
  });

  it("reorders categories", () => {
    moveCategory("recetas", -1);
    const list = ids();
    expect(list.indexOf("recetas")).toBeLessThan(list.indexOf("ver"));
    moveCategory("recetas", 1);
    expect(ids()).toEqual(DEFAULT_CATEGORIES.map((c) => c.id));
  });

  it("deleting a category sends its cards to the Inbox instead of losing them", () => {
    const id = addCategory("Temporary")!;
    addItem(card("a", id));
    addItem(card("b", "wishlist"));
    expect(deleteCategory(id)).toBe(1);
    expect(names()).not.toContain("Temporary");
    const moved = getState().items.find((i) => i.id === "a")!;
    expect(moved.categoryId).toBe(INBOX_ID);
    expect(moved.subcategory).toBeUndefined();
    expect(getState().items.find((i) => i.id === "b")!.categoryId).toBe("wishlist");
  });

  it("built-in categories can be hidden, and come back on reset", () => {
    deleteCategory("deporte");
    expect(ids()).not.toContain("deporte");
    resetCategories();
    expect(ids()).toContain("deporte");
  });

  it("a new category never reuses the id of a hidden built-in one", () => {
    deleteCategory("recetas");
    const id = addCategory("Recipes")!;
    expect(id).not.toBe("recetas");
    resetCategories();
    expect(new Set(ids()).size).toBe(ids().length);
  });

  it("the Inbox cannot be deleted or edited", () => {
    expect(deleteCategory(INBOX_ID)).toBe(0);
    updateCategory(INBOX_ID, { name: "Hacked" });
    expect(categoryById(getState(), INBOX_ID).name).toBe("Inbox");
  });

  it("categories survive a JSON backup round trip", () => {
    const id = addCategory("Trips with friends", { color: "viajes", view: "destinos" })!;
    updateCategory("recetas", { name: "Cooking" });
    const { subs } = getState();
    const restored = parseBackup(JSON.stringify(buildBackup([], subs)));
    importBackup({ items: [], subs: {} }, "replace");
    expect(names()).not.toContain("Trips with friends");
    importBackup(restored, "replace");
    expect(categoryById(getState(), id)).toMatchObject({ name: "Trips with friends", view: "destinos" });
    expect(categoryById(getState(), "recetas").name).toBe("Cooking");
  });
});
