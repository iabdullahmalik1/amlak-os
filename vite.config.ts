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
    // Five addresses: the public site at the root, the demo of every stakeholder view at /demo/, the Amlak app at /app/, the team console at /team/, and the brand kit at /brand/.
    rollupOptions: { input: { site: path.resolve(__dirname, "index.html"), demo: path.resolve(__dirname, "demo/index.html"), app: path.resolve(__dirname, "app/index.html"), team: path.resolve(__dirname, "team/index.html"), brand: path.resolve(__dirname, "brand/index.html") } },
  },
  server: { port: 5173, host: true },
});
