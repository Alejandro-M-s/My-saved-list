import { describe, expect, it } from "vitest";
import { simplify } from "./basemap";

describe("simplify", () => {
  const style = {
    sources: { ne2_shaded: {}, openmaptiles: {} },
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#000" } },
      { id: "natural_earth", type: "raster" },
      { id: "building", type: "fill" },
      { id: "poi_r1", type: "symbol", layout: { "text-field": "{name}" } },
      { id: "water", type: "fill", paint: { "fill-color": "#000" } },
      { id: "waterway_line_label", type: "symbol", layout: { "text-field": "{name}" } },
      { id: "label_city", type: "symbol", layout: { "text-field": "{name}" } },
    ],
  };

  it("quita relieve, edificios e iconos y deja un fondo claro", () => {
    const out = simplify(style);
    expect(out.layers.map((l) => l.id)).toEqual(["background", "water", "waterway_line_label", "label_city"]);
    expect(out.sources).not.toHaveProperty("ne2_shaded");
    expect(out.layers[0].paint?.["background-color"]).toBe("#f3f1ed");
  });

  it("no pone propiedades de línea en las etiquetas y usa nombres en español", () => {
    const out = simplify(style);
    const label = out.layers.find((l) => l.id === "waterway_line_label")!;
    expect(label.paint).not.toHaveProperty("line-color");
    expect(out.layers.find((l) => l.id === "label_city")!.layout?.["text-field"]).toEqual(["coalesce", ["get", "name:es"], ["get", "name"]]);
  });
});
