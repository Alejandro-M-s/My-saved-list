import { describe, expect, it } from "vitest";
import { extractHtmlMeta, extractTikTokHtml, isPrivateIp, parseWebVtt } from "../../api/preview.js";

describe("stateless link preview", () => {
  it("blocks private, loopback, and link-local IP addresses", () => {
    expect(isPrivateIp("127.0.0.1")).toBe(true);
    expect(isPrivateIp("10.0.0.5")).toBe(true);
    expect(isPrivateIp("192.168.1.1")).toBe(true);
    expect(isPrivateIp("172.16.5.10")).toBe(true);
    expect(isPrivateIp("169.254.169.254")).toBe(true);
    expect(isPrivateIp("::1")).toBe(true);
    expect(isPrivateIp("8.8.8.8")).toBe(false);
  });

  it("extracts OpenGraph metadata and JSON-LD hints", () => {
    const html = `
      <html>
        <head>
          <meta property="og:title" content="Kiri Ramen &amp; Co" />
          <meta name="description" content="Best tonkotsu in town" />
          <meta property="og:image" content="/cover.jpg" />
          <meta property="og:site_name" content="Kiri" />
          <script type="application/ld+json">
            {
              "@type": "Restaurant",
              "servesCuisine": "Japanese",
              "address": { "streetAddress": "10 Main St", "addressLocality": "Madrid", "addressCountry": "ES" },
              "geo": { "latitude": 40.42, "longitude": -3.70 }
            }
          </script>
        </head>
      </html>
    `;
    const meta = extractHtmlMeta(html, "https://kiri.example/menu");
    expect(meta.title).toBe("Kiri Ramen & Co");
    expect(meta.description).toBe("Best tonkotsu in town");
    expect(meta.image).toBe("https://kiri.example/cover.jpg");
    expect(meta.siteName).toBe("Kiri");
    expect(meta.hints).toEqual({
      cuisine: "Japanese",
      address: "10 Main St, Madrid, ES",
      lat: 40.42,
      lng: -3.7,
    });
  });

  it("parses WebVTT subtitles into clean plain text without duplicates", () => {
    const vtt = `WEBVTT
Kind: captions
Language: en

00:00:00.000 --> 00:00:02.000
<c>Best ramen in Madrid</c>

00:00:02.000 --> 00:00:04.000
Best ramen in Madrid

00:00:04.000 --> 00:00:06.000
Ask for the tonkotsu
`;
    expect(parseWebVtt(vtt)).toBe("Best ramen in Madrid Ask for the tonkotsu");
  });

  it("extracts TikTok caption, POI, stickers, subtitles, and carousel photos", () => {
    const payload = {
      __DEFAULT_SCOPE__: {
        "webapp.video-detail": {
          itemInfo: {
            itemStruct: {
              desc: "Hidden ramen bar",
              author: { uniqueId: "foodguide" },
              poi: { name: "Kiri Ramen", city: "Madrid" },
              stickersOnItem: [{ stickerText: ["Kiri Ramen", "Open till 11pm"] }],
              imagePost: {
                images: [
                  { imageURL: { urlList: ["https://cdn.example/1.jpg"] } },
                  { imageURL: { urlList: ["https://cdn.example/2.jpg"] } },
                ],
              },
              video: {
                subtitleInfos: [{ LanguageCodeName: "eng-US", Url: "https://cdn.example/subs.vtt" }],
              },
            },
          },
        },
      },
    };
    const html = `<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">${JSON.stringify(payload)}</script>`;
    const extracted = extractTikTokHtml(html);
    expect(extracted).toEqual({
      description: "Hidden ramen bar",
      author: "foodguide",
      image: "https://cdn.example/1.jpg",
      photos: ["https://cdn.example/1.jpg", "https://cdn.example/2.jpg"],
      location: "Kiri Ramen, Madrid",
      stickers: "Kiri Ramen | Open till 11pm",
      subtitleUrl: "https://cdn.example/subs.vtt",
    });
  });
});
