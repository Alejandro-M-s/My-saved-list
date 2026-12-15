import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORIES } from "../data/taxonomy";
import type { Item } from "../data/types";
import { buildEnrichPrompt, parseAiResponse } from "./ai";
import { href, parse } from "./router";

const baseItem: Item = {
  id: "a1",
  url: "https://example.com/ramen",
  source: "otro",
  createdAt: "2026-11-01T10:00:00Z",
  title: "Ramen bar",
  categoryId: "por-ordenar",
  tags: [],
  note: "quiero probar el tonkotsu",
  done: false,
  status: "pendiente",
  details: {
    rating: 4.5,
    grupo: "Tokio",
    indicaciones: "revisar dirección",
  },
};

describe("AI BYOK enrichment", () => {
  it("builds a prompt with categories, user note, and human-writing rules", () => {
    const prompt = buildEnrichPrompt(baseItem, DEFAULT_CATEGORIES);
    expect(prompt).toContain("https://example.com/ramen");
    expect(prompt).toContain("quiero probar el tonkotsu");
    expect(prompt).toContain("restaurantes");
    expect(prompt).toContain("Never use AI clichés");
  });

  it("parses fenced JSON, preserves owner fields, and detects new subcategories", () => {
    const raw = [
      "```json",
      JSON.stringify({
        status: "listo",
        title: "Kiri Ramen",
        categoryId: "restaurantes",
        subcategory: "Artisan Ramen",
        summary: "Small ramen bar focused on tonkotsu broth.",
        tags: ["#Ramen", "Madrid"],
        place: { path: ["Europe", "Spain", "Madrid"], address: "1 Calle Mayor" },
        details: { cuisine: "Japanese", price: "€€", link: "javascript:alert(1)" },
      }),
      "```",
    ].join("\n");

    const { patch, newSubcategory } = parseAiResponse(raw, baseItem, DEFAULT_CATEGORIES);
    expect(patch.status).toBe("listo");
    expect(patch.title).toBe("Kiri Ramen");
    expect(patch.categoryId).toBe("restaurantes");
    expect(patch.tags).toEqual(["ramen", "madrid"]);
    expect(patch.place).toEqual({ path: ["Europe", "Spain", "Madrid"], address: "1 Calle Mayor" });
    expect(patch.details?.rating).toBe(4.5);
    expect(patch.details?.grupo).toBe("Tokio");
    expect(patch.details?.indicaciones).toBeUndefined();
    expect(patch.details?.link).toBeUndefined();
    expect(newSubcategory).toEqual({ categoryId: "restaurantes", name: "Artisan Ramen" });
  });

  it("throws when AI response is not valid JSON", () => {
    expect(() => parseAiResponse("not json at all", baseItem, DEFAULT_CATEGORIES)).toThrow();
  });
});

describe("local shortcut routing", () => {
  it("parses and builds #/add with u/url and c/note parameters", () => {
    expect(parse("#/add?u=https%3A%2F%2Fvm.tiktok.com%2Fx&c=second%20spot")).toEqual({
      name: "add",
      url: "https://vm.tiktok.com/x",
      text: undefined,
      note: "second spot",
      desc: undefined,
      img: undefined,
    });
    expect(href({ name: "add", url: "https://vm.tiktok.com/x", note: "second spot" })).toBe(
      "#/add?url=https%3A%2F%2Fvm.tiktok.com%2Fx&note=second+spot",
    );
  });
});
