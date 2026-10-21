import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const layers = ["app", "pages", "widgets", "features", "entities", "shared"];

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: Object.fromEntries(
      layers.map((l) => [`@/${l}`, fileURLToPath(new URL(`./src/${l}`, import.meta.url))]),
    ),
  },
  server: {
    port: 3000,
    // в dev запросы /api идут на бэкенд, в проде это делает nginx
    proxy: { "/api": "http://localhost:4000" },
  },
});
