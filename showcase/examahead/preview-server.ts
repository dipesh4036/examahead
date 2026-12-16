import path from "node:path";
import fs from "node:fs";

const ROOT = path.resolve(import.meta.dir);
const PORT = Number(process.env.PORT ?? 4173);

const kitDir = path.resolve(ROOT, "kit");

async function buildBundle() {
  const result = await Bun.build({
    entrypoints: [path.join(ROOT, "main.tsx")],
    outdir: path.join(ROOT, ".dist"),
    naming: "[name].[ext]",
    target: "browser",
    format: "esm",
    minify: false,
    sourcemap: "inline",
    plugins: [
      {
        name: "external-kit-css",
        setup(build) {
          build.onLoad({ filter: /\.css$/ }, (args) => {
            if (args.path.startsWith(kitDir + path.sep)) {
              return { contents: "", loader: "css" };
            }
            return undefined;
          });
        },
      },
    ],
  });

  if (!result.success) {
    const errors = result.logs.map((l) => l.message).join("\n");
    throw new Error(`Showcase bundle failed:\n${errors}`);
  }
}

await buildBundle();

const server = Bun.serve({
  port: PORT,
  hostname: "127.0.0.1",
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(
        fs.readFileSync(path.join(ROOT, "index.html"), "utf8"),
        { headers: { "content-type": "text/html; charset=utf-8" } }
      );
    }
    if (url.pathname.startsWith("/kit/") && url.pathname.endsWith(".css")) {
      const rel = url.pathname.slice(1);
      const target = path.resolve(ROOT, rel);
      const kitRoot = path.resolve(ROOT, "kit");
      if (target.startsWith(kitRoot + path.sep) && fs.existsSync(target)) {
        return new Response(fs.readFileSync(target, "utf8"), {
          headers: { "content-type": "text/css; charset=utf-8" },
        });
      }
    }
    if (url.pathname === "/bundle.js") {
      return new Response(
        fs.readFileSync(path.join(ROOT, ".dist/main.js"), "utf8"),
        { headers: { "content-type": "application/javascript; charset=utf-8" } }
      );
    }
    if (url.pathname === "/bundle.css") {
      const cssPath = path.join(ROOT, ".dist/main.css");
      if (fs.existsSync(cssPath)) {
        return new Response(fs.readFileSync(cssPath, "utf8"), {
          headers: { "content-type": "text/css; charset=utf-8" },
        });
      }
    }
    if (url.pathname === "/favicon.ico") {
      return new Response(null, { status: 204 });
    }
    return new Response("Not found", { status: 404 });
  },
});

console.log(`ExamAhead Stageshow preview listening on http://127.0.0.1:${server.port}`);
