import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      workbox: { navigateFallbackDenylist: [/^\/api\//, /^\/privacidad/] },
      manifest: {
        name: "Guardados",
        short_name: "Guardados",
        description: "Save, organize, map, and share links, TikToks, places, and ideas locally",
        lang: "en",
        start_url: "/",
        display: "standalone",
        background_color: "#2a0a14",
        theme_color: "#2a0a14",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        share_target: { action: "/", method: "GET", params: { title: "title", text: "text", url: "url" } },
      },
    }),
  ],
});
