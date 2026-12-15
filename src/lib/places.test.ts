import { describe, expect, it } from "vitest";
import { SAMPLE_ITEMS } from "../data/samples";
import type { Item } from "../data/types";
import { filterByPlace, mapsLink, nextPlaceLevel, onGeneralMap, shortPlace } from "./places";
import { groupItems, groupNames, NO_GROUP } from "./groups";

const rest = SAMPLE_ITEMS.filter((i) => i.categoryId === "restaurantes");

describe("places", () => {
  it("drills down level by level", () => {
    expect(nextPlaceLevel(rest, []).map((p) => p.name)).toEqual(["Europe"]);
    expect(nextPlaceLevel(rest, ["Europe"])).toEqual([
      { name: "Spain", count: 3 },
      { name: "Portugal", count: 1 },
    ]);
    expect(nextPlaceLevel(rest, ["Europe", "Spain", "Madrid", "Madrid"]).map((p) => p.name)).toEqual([
      "Chamberí",
      "Malasaña",
      "Tetuán",
    ]);
  });

  it("filters by prefix", () => {
    expect(filterByPlace(rest, ["Europe", "Portugal"]).map((i) => i.title)).toEqual(["Pizzería Forno"]);
    expect(filterByPlace(rest, [])).toHaveLength(rest.length);
  });

  it("formats short place without duplicates", () => {
    expect(shortPlace(rest[0])).toBe("Madrid · Chamberí");
    expect(shortPlace(rest[3])).toBe("Lisbon · Bairro Alto");
  });
});

describe("Google Maps", () => {
  it("uses the Maps link directly when item came from Google Maps", () => {
    const it = { ...rest[0], url: "https://maps.app.goo.gl/abc" };
    expect(mapsLink(it)).toBe("https://maps.app.goo.gl/abc");
  });
  it("otherwise searches by title and address", () => {
    expect(mapsLink(rest[0])).toBe(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Casa Moreno, 12 Example St, Madrid")}`,
    );
  });
  it("returns null when place is missing", () => {
    expect(mapsLink({ ...rest[0], place: undefined })).toBeNull();
  });
});

describe("onGeneralMap", () => {
  const base = { place: { path: ["Spain"], lat: 40, lng: -3 }, details: {} } as unknown as Item;
  it("always shows places in map-enabled categories", () => {
    for (const categoryId of ["restaurantes", "cafes-bares", "viajes", "experiencias"]) expect(onGeneralMap({ ...base, categoryId })).toBe(true);
  });
  it("shows other categories only when explicitly pinned", () => {
    expect(onGeneralMap({ ...base, categoryId: "casa" })).toBe(false);
    expect(onGeneralMap({ ...base, categoryId: "casa", details: { enMapa: true } })).toBe(true);
  });
  it("hides items without coordinates even if flagged", () => {
    expect(onGeneralMap({ ...base, categoryId: "casa", place: { path: ["Spain"] }, details: { enMapa: true } })).toBe(false);
  });
});

describe("trip groups", () => {
  const trip = (id: string, path: string[], grupo?: string) => ({ id, place: { path }, details: grupo ? { grupo } : {} }) as unknown as Item;
  it("keeps user groups first and ungrouped items at the end", () => {
    const items = [
      trip("a", ["Europe", "Spain", "Balearic Islands", "Menorca"]),
      trip("b", ["Europe", "Spain", "Balearic Islands", "Mallorca"], "Balearics"),
      trip("c", ["Europe", "Spain", "Balearic Islands", "Menorca", "Ciutadella"], "Balearics"),
      trip("d", []),
      trip("e", ["Europe", "Italy", "Sicily"], "Italy"),
    ];
    expect(groupItems(items).map(([n, l]) => [n, l.map((i) => i.id)])).toEqual([
      ["Balearics", ["b", "c"]],
      ["Italy", ["e"]],
      [NO_GROUP, ["a", "d"]],
    ]);
    expect(groupNames(items)).toEqual(["Balearics", "Italy"]);
  });
});
