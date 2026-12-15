import { describe, expect, it } from "vitest";
import { productName, safeLink, whereToBuy } from "./product";

describe("product", () => {
  it("solo deja enlaces web", () => {
    expect(safeLink("javascript:alert(1)")).toBeUndefined();
    expect(safeLink("westwing.es/abrebotellas")).toBe("https://westwing.es/abrebotellas");
    expect(safeLink(" ")).toBeUndefined();
  });
  it("no repite la marca", () => {
    expect(productName({ brand: "Mercedes-Benz", model: "380 SL (R107)" })).toBe("Mercedes-Benz 380 SL (R107)");
    expect(productName({ brand: "Casio", model: "Casio MDV-106" })).toBe("Casio MDV-106");
    expect(productName({ brand: "Casio" })).toBe("Casio");
  });
  it("busca cuando no hay enlace", () => {
    const r = whereToBuy({ title: "Coche", details: { brand: "Mercedes-Benz", model: "380 SL", year: 1984 } });
    expect(r.search).toBe(true);
    expect(r.href).toContain("Mercedes-Benz%20380%20SL%201984");
    expect(whereToBuy({ name: "Seiko 5", link: "https://seiko.es" })).toEqual({ href: "https://seiko.es/", search: false });
  });
});
