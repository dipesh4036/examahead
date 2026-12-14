import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "src");

function walkTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      results.push(...walkTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry) && !entry.endsWith(".d.ts")) {
      results.push(full);
    }
  }
  return results;
}

function resolveImport(fromFile: string, spec: string): string | null {
  let target: string | null = null;
  if (spec.startsWith("@/")) {
    target = path.join(SRC_DIR, spec.slice(2));
  } else if (spec.startsWith(".")) {
    target = path.resolve(path.dirname(fromFile), spec);
  }
  if (!target) return null;

  const candidates = [
    target,
    `${target}.ts`,
    `${target}.tsx`,
    path.join(target, "index.ts"),
    path.join(target, "index.tsx"),
  ];
  for (const cand of candidates) {
    try {
      if (statSync(cand).isFile()) return cand;
    } catch {
      // Not found
    }
  }
  return null;
}

function extractImports(content: string): string[] {
  const specs: string[] = [];
  const regex = /(?:import|export)\s+(?:type\s+)?(?:[^"'`]*?\s+from\s+)?["'`]([^"'`]+)["'`]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    specs.push(match[1]);
  }
  return specs;
}

function main() {
  const files = walkTsFiles(SRC_DIR);
  const graph = new Map<string, string[]>();
  const errors: string[] = [];

  for (const file of files) {
    const rel = path.relative(ROOT, file);
    const content = readFileSync(file, "utf8");
    const isClient = /^\s*["']use client["']/.test(content);
    const imports = extractImports(content);

    // 1. Unsafe typing check
    if (/(\:\s*any\b|\bas\s+any\b|@ts-ignore|@ts-expect-error)/.test(content)) {
      errors.push(`Unsafe TypeScript escape hatch in ${rel}`);
    }

    // 2. Client -> Server boundary check
    if (isClient) {
      for (const spec of imports) {
        if (
          spec.startsWith("@/server/") ||
          spec === "@/lib/db" ||
          spec === "@/lib/dal" ||
          spec === "@/auth" ||
          spec === "next/headers" ||
          spec === "@prisma/client"
        ) {
          errors.push(`Client component ${rel} imports server-only module "${spec}"`);
        }
      }
    }

    // 3. Build local dependency graph for cycle detection
    const deps: string[] = [];
    for (const spec of imports) {
      const resolved = resolveImport(file, spec);
      if (resolved) deps.push(resolved);
    }
    graph.set(file, deps);
  }

  // 4. DFS circular dependency detection
  const state = new Map<string, "visiting" | "visited">();
  const stack: string[] = [];

  function dfs(node: string) {
    state.set(node, "visiting");
    stack.push(node);
    for (const dep of graph.get(node) ?? []) {
      const depState = state.get(dep);
      if (depState === "visiting") {
        const idx = stack.indexOf(dep);
        const cycle = [...stack.slice(idx), dep].map((f) => path.relative(ROOT, f));
        errors.push(`Circular dependency detected: ${cycle.join(" -> ")}`);
      } else if (!depState) {
        dfs(dep);
      }
    }
    stack.pop();
    state.set(node, "visited");
  }

  for (const file of files) {
    if (!state.has(file)) dfs(file);
  }

  if (errors.length > 0) {
    console.error("Architecture check failed:\n" + errors.map((e) => ` - ${e}`).join("\n"));
    process.exit(1);
  }

  console.log(`Architecture check passed: ${files.length} files scanned, 0 cycles, 0 boundary violations, 0 unsafe casts.`);
}

main();
