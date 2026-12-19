import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import fs from "node:fs";
import { ROLE_PATHS } from "./src/os/paths";

// BASE_PATH lets the same build run at a domain root or under /<repo>/ on GitHub Pages.
export default defineConfig({
  base: process.env.BASE_PATH || "/",
  plugins: [react(), tailwindcss(), readablePaths(), readablePathsDev()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: {
    chunkSizeWarningLimit: 2000,
    sourcemap: false,
    // Six addresses (plus /test/ for invited testers): the public site at the root, the demo of every stakeholder view at /demo/, the Amlak app at /app/, the team console at /team/, and the brand kit at /brand/.
    rollupOptions: { input: { site: path.resolve(__dirname, "index.html"), demo: path.resolve(__dirname, "demo/index.html"), app: path.resolve(__dirname, "app/index.html"), team: path.resolve(__dirname, "team/index.html"), brand: path.resolve(__dirname, "brand/index.html"), test: path.resolve(__dirname, "test/index.html") } },
  },
  server: { port: 5173, host: true },
});

/** After the build, give every side of the platform its own address: /admin/ (the admin panel), /investor/ (the Amlak
    app) and one per workspace role (/bank/, /broker/ and the rest), each a copy of the right page that opens in that
    role. GitHub Pages serves them as ordinary folders. */
function readablePaths() {
  return {
    name: "amlak-readable-paths",
    apply: "build" as const,
    closeBundle() {
      const out = path.resolve(__dirname, "dist");
      const copy = (from: string, to: string, role?: string) => {
        const src = path.join(out, from, "index.html");
        if (!fs.existsSync(src)) return;
        let html = fs.readFileSync(src, "utf8");
        if (role) html = html.replace("<head>", `<head>\n    <script>window.__AMLAK_ROLE__ = ${JSON.stringify(role)};</script>`);
        fs.mkdirSync(path.join(out, to), { recursive: true });
        fs.writeFileSync(path.join(out, to, "index.html"), html);
      };
      copy("team", "admin");
      copy("app", "investor");
      for (const [role, slug] of Object.entries(ROLE_PATHS)) copy("demo", slug, role);
    },
  };
}

/** The same readable addresses while developing: /admin/ serves the team page, /investor/ the app, /bank/ the demo in
    the bank role. */
function readablePathsDev() {
  const toRole = new Map(Object.entries(ROLE_PATHS).map(([role, slug]) => [slug, role]));
  return {
    name: "amlak-readable-paths-dev",
    apply: "serve" as const,
    configureServer(server: { middlewares: { use: (fn: (req: { url?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: () => void }, next: () => void) => void) => void } }) {
      server.middlewares.use((req, res, next) => {
        const m = req.url?.match(/^\/([a-z-]+)\/(\?[^#]*)?$/);
        if (m) {
          const [, seg, qs = ""] = m;
          if (seg === "admin") req.url = `/team/${qs}`;
          else if (seg === "investor") req.url = `/app/${qs}`;
          else if (toRole.has(seg)) { res.statusCode = 302; res.setHeader("Location", `/demo/${qs ? `${qs}&` : "?"}role=${toRole.get(seg)}`); res.end(); return; }
        }
        next();
      });
    },
  };
}

