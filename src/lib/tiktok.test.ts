import { describe, expect, it } from "vitest";
import { extractUrl, isTikTok } from "./tiktok";
import { parse } from "./router";

describe("compartir", () => {
  it("saca el enlace del texto que manda TikTok", () => {
    expect(extractUrl(undefined, "Mira este vídeo https://vm.tiktok.com/ZGabc123/ ¡increíble!")).toBe("https://vm.tiktok.com/ZGabc123/");
    expect(extractUrl("https://www.tiktok.com/@a/video/1).")).toBe("https://www.tiktok.com/@a/video/1");
    expect(extractUrl(undefined, "sin enlace")).toBeNull();
  });

  it("reconoce enlaces de TikTok", () => {
    expect(isTikTok("https://vm.tiktok.com/x")).toBe(true);
    expect(isTikTok("https://www.tiktok.com/@a/video/1")).toBe(true);
    expect(isTikTok("https://example.com/tiktok.com")).toBe(false);
  });

  it("lee la ruta de guardar", () => {
    expect(parse("#/add?url=https%3A%2F%2Fvm.tiktok.com%2Fx")).toEqual({ name: "add", url: "https://vm.tiktok.com/x", text: undefined });
    expect(parse("#/c/restaurantes")).toEqual({ name: "category", id: "restaurantes" });
  });
});

import { videoIdFromUrl } from "./tiktok";
describe("videoIdFromUrl", () => {
  it("saca el id de un enlace largo", () => {
    expect(videoIdFromUrl("https://www.tiktok.com/@casa/video/7385438190412516630?lang=es")).toBe("7385438190412516630");
  });
  it("no lo inventa en un enlace corto", () => {
    expect(videoIdFromUrl("https://vm.tiktok.com/ZN8rXUYQc/")).toBeNull();
  });
});
