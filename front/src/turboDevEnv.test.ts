/**
 * @jest-environment node
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * `npm run dev` runs `next dev` through `turbo run dev`, and turbo hands the
 * task only the variables in `passThroughEnv`. A server variable missing from
 * that list reaches the container but never reaches Next.js: without
 * AUTH_SECRET, every NextAuth route answered 500 with MissingSecret and the
 * institution login showed "server error".
 */

const SRC_DIR = __dirname;
const TURBO_JSON = join(__dirname, "..", "..", "turbo.json");

/** NextAuth reads this one itself, so the source may never name it. */
const READ_BY_NEXT_AUTH = ["AUTH_SECRET"];

/** `next dev` and `next build` set this one themselves. */
const SET_BY_NEXT = new Set(["NODE_ENV"]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    if (!/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) {
      return [];
    }
    return [path];
  });
}

function serverEnvNames(): string[] {
  const names = new Set(READ_BY_NEXT_AUTH);
  for (const file of sourceFiles(SRC_DIR)) {
    for (const match of readFileSync(file, "utf8").matchAll(
      /process\.env\.([A-Z0-9_]+)/g,
    )) {
      // Turbo passes NEXT_PUBLIC_* to Next.js tasks on its own.
      if (!match[1].startsWith("NEXT_PUBLIC_") && !SET_BY_NEXT.has(match[1])) {
        names.add(match[1]);
      }
    }
  }
  return [...names].sort();
}

describe("turbo dev task", () => {
  it("passes every server variable the front reads through to next dev", () => {
    const turbo = JSON.parse(readFileSync(TURBO_JSON, "utf8")) as {
      tasks: { dev: { passThroughEnv?: string[] } };
    };
    const passed = new Set(turbo.tasks.dev.passThroughEnv ?? []);

    const missing = serverEnvNames().filter((name) => !passed.has(name));

    expect(missing).toEqual([]);
  });
});
