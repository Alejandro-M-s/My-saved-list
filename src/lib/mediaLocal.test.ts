import { describe, expect, it } from "vitest";
import type { Item } from "../data/types";
import { compressImageDataUrl, estimateItemsStorage, formatBytes } from "./mediaLocal";

describe("local media utilities", () => {
  it("formats byte sizes readably", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(1_572_864)).toBe("1.5 MB");
  });

  it("estimates storage and counts large embedded thumbnails", () => {
    const bigData = "data:image/jpeg;base64," + "A".repeat(80_000);
    const items: Item[] = [
      {
        id: "1",
        url: "https://example.com/1",
        source: "otro",
        createdAt: "2026-10-01T10:00:00Z",
        title: "One",
        categoryId: "wishlist",
        tags: [],
        thumbnail: bigData,
        done: false,
        status: "listo",
        details: {},
      },
      {
        id: "2",
        url: "https://example.com/2",
        source: "otro",
        createdAt: "2026-10-01T10:00:00Z",
        title: "Two",
        categoryId: "wishlist",
        tags: [],
        done: false,
        status: "listo",
        details: {},
      },
    ];
    const stats = estimateItemsStorage(items);
    expect(stats.imageBytes).toBe(bigData.length);
    expect(stats.largeImages).toBe(1);
    expect(stats.totalBytes).toBeGreaterThan(stats.imageBytes);
  });

  it("returns non-data URLs untouched during compression", async () => {
    expect(await compressImageDataUrl("https://example.com/cover.jpg")).toBe("https://example.com/cover.jpg");
  });
});
