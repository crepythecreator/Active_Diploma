import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const layers = ["app", "pages", "widgets", "features", "entities", "shared"];

export default defineConfig(({ mode }) => {
  // Адрес бэкенда для dev-прокси; меняется в .env.local (VITE_DEV_API_TARGET)
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = env.VITE_DEV_API_TARGET || "http://localhost:4000";

  return {
    plugins: [react()],
    resolve: {
      alias: Object.fromEntries(
        layers.map((l) => [`@/${l}`, fileURLToPath(new URL(`./src/${l}`, import.meta.url))]),
      ),
    },
    server: {
      port: 3000,
      // в dev запросы /api и загруженные обложки (/uploads) идут на бэкенд, в проде это делает nginx
      proxy: { "/api": apiTarget, "/uploads": apiTarget },
      // Показ через туннель (cloudflared): запросы приходят с адреса вида *.trycloudflare.com
      allowedHosts: [".trycloudflare.com"],
    },
  };
});
