import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Локальная (офлайн) сборка: обычный браузерный SPA без сервера.
 * Из неё собираются Windows-программа (Electron) и Android-приложение (Capacitor).
 */
const r = (p: string) => resolve(import.meta.dirname, p);

export default defineConfig({
  root: r("local"),
  publicDir: r("public"),
  base: "/",
  plugins: [react(), tailwindcss()],
  resolve: { alias: [{ find: /^@\//, replacement: r("src") + "/" }] },
  optimizeDeps: { exclude: ["@electric-sql/pglite"] },
  server: { port: 5174, fs: { allow: [r(".")] } },
  build: { outDir: r("dist-local"), emptyOutDir: true, target: "es2022", chunkSizeWarningLimit: 4000 },
});
