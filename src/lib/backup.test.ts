import { describe, expect, it } from "vitest";
import type { Item } from "../data/types";
import { buildBackup, mergeBackupItems, mergeSubs, parseBackup } from "./backup";

const sampleItem = (id: string, url: string, createdAt = "2026-10-01T10:00:00Z"): Item => ({
  id,
  url,
  source: "otro",
  createdAt,
  title: `Item ${id}`,
  categoryId: "wishlist",
  tags: ["tag1"],
  done: false,
  status: "listo",
  details: { brand: "Acme" },
});

describe("backup JSON export/import", () => {
  it("builds and parses a valid backup payload", () => {
    const item = sampleItem("i1", "https://example.com/a");
    const payload = buildBackup([item], { wishlist: ["Alcanzable ahora", "Nueva"] });
    expect(payload.version).toBe(1);

    const parsed = parseBackup(JSON.stringify(payload));
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0].url).toBe("https://example.com/a");
    expect(parsed.items[0].details.brand).toBe("Acme");
    expect(parsed.subs.wishlist).toEqual(["Alcanzable ahora", "Nueva"]);
  });

  it("sanitizes unsafe links and accepts bare item arrays", () => {
    const raw = JSON.stringify([
      {
        url: "https://example.com/item",
        title: "Product",
        thumbnail: "javascript:alert(1)",
        details: { link: "javascript:void(0)" },
      },
    ]);
    const parsed = parseBackup(raw);
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0].thumbnail).toBeUndefined();
    expect(parsed.items[0].details.link).toBeUndefined();
  });

  it("throws on malformed JSON or empty invalid entries", () => {
    expect(() => parseBackup("{not json")).toThrow();
    expect(() => parseBackup(JSON.stringify({ items: [{ title: "Missing URL" }] }))).toThrow();
  });

  it("merges items without duplicating URLs and avoids ID collisions", () => {
    const existing = [sampleItem("same-id", "https://example.com/1", "2026-10-01T10:00:00Z")];
    const incoming = [
      sampleItem("other-id", "https://example.com/1", "2026-10-02T10:00:00Z"),
      sampleItem("same-id", "https://example.com/2", "2026-10-03T10:00:00Z"),
    ];
    const merged = mergeBackupItems(existing, incoming);
    expect(merged.added).toHaveLength(1);
    expect(merged.skipped).toBe(1);
    expect(merged.items).toHaveLength(2);
    expect(merged.items[0].url).toBe("https://example.com/2");
    expect(merged.items[0].id).not.toBe("same-id");
  });

  it("merges subcategories cleanly without duplicates", () => {
    expect(mergeSubs({ restaurantes: ["Italiana", "Japonesa"] }, { restaurantes: ["Japonesa", "Tapas"], viajes: ["Europa"] })).toEqual({
      restaurantes: ["Italiana", "Japonesa", "Tapas"],
      viajes: ["Europa"],
    });
  });
});
