import { describe, expect, it } from "vitest";
import type { Item, Photo } from "../data/types";
import { addItem, findByUrl, finishCarousel, optionUrl, removeSamples, rereadItem } from "./store";

const fotos = (n: number): Photo[] => Array.from({ length: n }, (_, i) => ({ url: `https://x/${i + 1}.jpg`, keep: true }));

function carrusel(id: string, n: number): Item {
  return {
    id,
    url: `https://www.tiktok.com/@a/photo/${id}`,
    source: "tiktok",
    createdAt: "2026-11-19T10:00:00Z",
    caption: "5 relojes por menos de 100 €",
    title: "Carrusel",
    categoryId: "por-ordenar",
    tags: [],
    note: "el de la foto 3",
    done: false,
    status: "elegir",
    details: {},
    photos: fotos(n),
  };
}

describe("carruseles", () => {
  removeSamples();

  it("el enlace de cada opción es el del post con #foto-N", () => {
    expect(optionUrl("https://www.tiktok.com/@a/photo/1#foto-2", 4)).toBe("https://www.tiktok.com/@a/photo/1#foto-4");
  });

  it("guía: una sola tarjeta con las fotos elegidas, en orden", () => {
    addItem(carrusel("g1", 4));
    const photos = fotos(4).map((p, i) => ({ ...p, keep: i !== 3 }));
    expect(finishCarousel("g1", "guia", photos)).toBe(1);
    const g = findByUrl("https://www.tiktok.com/@a/photo/g1")!;
    expect(g.status).toBe("pendiente");
    expect(g.details.carrusel).toBe("guia");
    expect(g.photos?.filter((p) => p.keep)).toHaveLength(3);
  });

  it("opciones: una tarjeta por foto elegida, todas con la foto que explica la lista", () => {
    addItem(carrusel("o1", 5));
    const photos: Photo[] = fotos(5).map((p, i) => ({ url: p.url, keep: i === 2 || i === 4, ...(i === 0 ? { intro: true } : {}) }));
    expect(finishCarousel("o1", "opciones", photos)).toBe(2);
    const orig = findByUrl("https://www.tiktok.com/@a/photo/o1")!;
    expect(orig.thumbnail).toBe("https://x/3.jpg");
    expect(orig.photos?.filter((p) => p.keep).map((p) => p.url)).toEqual(["https://x/3.jpg"]);
    const otra = findByUrl("https://www.tiktok.com/@a/photo/o1#foto-5")!;
    expect(otra.status).toBe("pendiente");
    expect(otra.details.carrusel).toBe("opciones");
    expect(otra.note).toBe("el de la foto 3");
    expect(otra.photos).toEqual([
      { url: "https://x/1.jpg", keep: false, intro: true },
      { url: "https://x/5.jpg", keep: true },
    ]);
    // Repetirlo no crea otra vez la misma opción.
    expect(finishCarousel("o1", "opciones", photos)).toBe(1);
  });

  it("volver a ordenar un carrusel ya hecho, aunque sea entero, lo marca para releer", () => {
    addItem({ ...carrusel("g2", 3), status: "listo", details: { carrusel: "guia", indicaciones: "vieja" } });
    expect(finishCarousel("g2", "guia", fotos(3))).toBe(1);
    const g = findByUrl("https://www.tiktok.com/@a/photo/g2")!;
    expect(g.status).toBe("pendiente");
    expect(g.details.releer).toBe(true);
    expect(g.details.indicaciones).toBeUndefined();
    expect(g.details.carrusel).toBe("guia");
  });

  it("releer: vuelve a pendientes con tu comentario y conserva lo tuyo", () => {
    addItem({ ...carrusel("v1", 1), photos: undefined, url: "https://www.tiktok.com/@a/video/v1", status: "listo", details: { rating: 4, grupo: "Japón" } });
    rereadItem("v1", "  la receta, no el bar ");
    const v = findByUrl("https://www.tiktok.com/@a/video/v1")!;
    expect(v.status).toBe("pendiente");
    expect(v.note).toBe("la receta, no el bar");
    expect(v.details).toEqual({ rating: 4, grupo: "Japón", releer: true });
  });
});
