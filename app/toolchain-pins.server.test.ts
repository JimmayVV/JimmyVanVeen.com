// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

// The Node and npm versions are pinned in places that different tools read:
// .nvmrc (nvm, mise, CI, Netlify's build), package.json devEngines (npm
// itself, which refuses install/ci/run on a mismatch), engines.node, and
// netlify.toml NPM_VERSION (Netlify can't read devEngines). When they disagree
// the build passes in one place and fails in another, so this test keeps them
// in step.
const root = resolve(import.meta.dirname, "..");

function read(file: string): string {
  return readFileSync(resolve(root, file), "utf8");
}

function field(value: unknown, ...path: string[]): string {
  let current = value;
  for (const key of path) {
    if (typeof current !== "object" || current === null || !(key in current)) {
      throw new Error(`package.json has no ${path.join(".")}`);
    }
    current = Reflect.get(current, key);
  }
  if (typeof current !== "string") throw new Error(`${path.join(".")} is not a string`);
  return current;
}

/** "^26.14.0" or ">=26.14.0" -> [26, 14, 0] */
function floor(range: string): number[] {
  const match = /^(?:\^|>=)(\d+)\.(\d+)\.(\d+)$/.exec(range);
  if (!match) throw new Error(`expected ^x.y.z or >=x.y.z, got ${range}`);
  return match.slice(1).map(Number);
}

const pkg: unknown = JSON.parse(read("package.json"));
const nodeRange = field(pkg, "devEngines", "runtime", "version");
const npmRange = field(pkg, "devEngines", "packageManager", "version");

describe("toolchain pins", () => {
  it("devEngines names node and npm", () => {
    expect(field(pkg, "devEngines", "runtime", "name")).toBe("node");
    expect(field(pkg, "devEngines", "packageManager", "name")).toBe("npm");
  });

  it(".nvmrc is the exact Node version devEngines.runtime pins", () => {
    expect(read(".nvmrc").trim().split(".").map(Number)).toEqual(floor(nodeRange));
  });

  it("engines.node has the same floor as devEngines.runtime", () => {
    expect(floor(field(pkg, "engines", "node"))).toEqual(floor(nodeRange));
  });

  it("netlify.toml NPM_VERSION is the npm version devEngines pins", () => {
    const npmVersion = /^NPM_VERSION\s*=\s*"([^"]+)"/m.exec(read("netlify.toml"))?.[1];
    expect(npmVersion?.split(".").map(Number)).toEqual(floor(npmRange));
  });
});
