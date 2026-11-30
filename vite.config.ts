import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

// BASE_PATH lets the same build run at a domain root or under /<repo>/ on GitHub Pages.
export default defineConfig({
  base: process.env.BASE_PATH || "/",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: {
    chunkSizeWarningLimit: 2000,
    sourcemap: false,
    // Three ways in: platform views at the root, the Amlak app at /app/, the Amlak team console at /team/.
    rollupOptions: { input: { main: path.resolve(__dirname, "index.html"), app: path.resolve(__dirname, "app/index.html"), team: path.resolve(__dirname, "team/index.html") } },
  },
  server: { port: 5173, host: true },
});
