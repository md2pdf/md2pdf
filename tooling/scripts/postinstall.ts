import { copyFile, mkdir, readFile, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import { CACHE_DIR } from "./forge.const.ts";
import {
  atomicWrite,
  execFileAsync,
  existsAsync,
  getWorkspacePackages,
  readJson,
  stripJsonComments,
} from "./utils.ts";

type WorkspaceEntry = {
  dir: string;
  name: string;
};

const PACKAGES_FILE = join(CACHE_DIR, "packages.json");

/**
 * Shallow compare of package lists.
 * Assumes stable sorting.
 */
const isSamePackages = (
  a: WorkspaceEntry[] | null,
  b: WorkspaceEntry[],
): boolean => {
  if (!a || a.length !== b.length) return false;
  return a.every((pkg, i) => pkg.name === b[i].name && pkg.dir === b[i].dir);
};

/**
 * Updates VSCode conventional commit scopes.
 * Skips if .vscode/settings.json is missing.
 */
const updateVSCodeScopes = async (scopes: string[]) => {
  const file = ".vscode/settings.json";
  if (!(await existsAsync(file))) return;

  const raw = await readFile(file, "utf8");
  const json = JSON.parse(stripJsonComments(raw));

  json["conventionalCommits.scopes"] = scopes;

  await atomicWrite(file, JSON.stringify(json, null, 2));
};

type CommitlintConfig = {
  rules?: {
    "scope-enum"?: [number, string, string[]];
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

/**
 * Updates commitlint scope enum rule.
 * Uses read/write instead of import mutation to avoid cache issues.
 */
const updateCommitlint = async (scopes: string[]) => {
  const file = ".commitlintrc.json";
  if (!(await existsAsync(file))) return;

  const config = await readJson<CommitlintConfig>(file);

  if (!config?.rules?.["scope-enum"]) return;

  config.rules["scope-enum"][2] = scopes;

  await atomicWrite(file, JSON.stringify(config, null, 2));
};

/**
 * Generates TS path mappings for workspace packages.
 * Skips missing tsconfig files.
 *
 * NOTE: Uses simple replace — safe enough given controlled format.
 * Can be upgraded to jsonc-parser later.
 */
const updateTsPaths = async (packages: WorkspaceEntry[]) => {
  const paths = Object.fromEntries(
    packages.map(({ name, dir }) => [name, [`./${dir}/src`, `./${dir}/dist`]]),
  );

  const updateFile = async (file: string) => {
    if (!(await existsAsync(file))) return;

    const raw = await readFile(file, "utf8");

    const updated = raw.replace(
      /"paths":\s*\{([\s\S]*?)\}/,
      () => `"paths": ${JSON.stringify(paths, null, 2)}`,
    );

    await atomicWrite(file, updated);
  };

  await Promise.all([
    updateFile("tsconfig.json"),
    updateFile("tsconfig.build.json"),
  ]);
};

/**
 * Synchronizes the Typst compiler WebAssembly binary to the workspace root
 * and updates the official jsDelivr CDN links if Typst has been upgraded.
 * Ensures zero-drift and only writes to disk when an upgrade or missing file is detected.
 */
const syncTypstWasm = async () => {
  const rootWasm = "typst_ts_web_compiler_bg.wasm";
  const corePkg = join("packages", "core", "package.json");

  if (!(await existsAsync(corePkg))) return;

  try {
    const req = createRequire(join(process.cwd(), corePkg));
    const compilerPkgJson = req.resolve(
      "@myriaddreamin/typst-ts-web-compiler/package.json",
    );
    const sourceWasm = join(
      dirname(compilerPkgJson),
      "pkg",
      "typst_ts_web_compiler_bg.wasm",
    );

    if (!(await existsAsync(sourceWasm))) {
      console.warn("⚠️ Typst compiler WASM not found at:", sourceWasm);
      return;
    }

    const compilerPkg = await readJson<{ version?: string }>(compilerPkgJson);
    const installedVersion = compilerPkg?.version;

    let versionChanged = false;
    const compilerTsPath = "packages/core/src/compiler.ts";

    if (installedVersion && (await existsAsync(compilerTsPath))) {
      const compilerTs = await readFile(compilerTsPath, "utf-8");
      const currentMatch = compilerTs.match(
        /@myriaddreamin\/typst-ts-web-compiler@([0-9a-zA-Z.-]+)/,
      );
      const currentVersion = currentMatch?.[1];

      if (currentVersion && currentVersion !== installedVersion) {
        versionChanged = true;
        console.info(
          `🔄 Typst upgrade detected: ${currentVersion} → ${installedVersion}`,
        );

        const cdnFiles = [
          "packages/core/src/compiler.ts",
          "packages/core/src/types.ts",
          "packages/core/src/core.test.ts",
          "packages/core/README.md",
        ];

        for (const file of cdnFiles) {
          if (await existsAsync(file)) {
            const content = await readFile(file, "utf-8");
            const updated = content.replace(
              /@myriaddreamin\/typst-ts-web-compiler@[0-9a-zA-Z.-]+/g,
              `@myriaddreamin/typst-ts-web-compiler@${installedVersion}`,
            );
            if (updated !== content) {
              await atomicWrite(file, updated);
            }
          }
        }
        console.info(`✅ Synced official CDN version to @${installedVersion}`);
      }
    }

    const sourceStat = await stat(sourceWasm);
    let shouldCopy = versionChanged;

    if (!shouldCopy) {
      if (await existsAsync(rootWasm)) {
        const targetStat = await stat(rootWasm);
        if (sourceStat.size !== targetStat.size) {
          shouldCopy = true;
        }
      } else {
        shouldCopy = true;
      }
    }

    if (shouldCopy) {
      console.info("🔄 Syncing typst_ts_web_compiler_bg.wasm to root...");
      await copyFile(sourceWasm, rootWasm);
      console.info("✅ Typst WASM synced successfully");
    }
  } catch (error) {
    console.warn("⚠️ Failed to sync Typst WASM and CDN links:", error);
  }
};

/**
 * Main entrypoint.
 *
 * Responsibilities:
 * - Always ensure `.turboforge/packages.json` exists
 * - Detect workspace drift (new/removed packages)
 * - Sync dependent tooling ONLY when drift is detected
 * - Ensure root Typst compiler WebAssembly binary is synchronized
 *
 * Design principles:
 * - Idempotent
 * - Fast on no-op
 * - Safe in CI environments
 */
const main = async () => {
  try {
    await mkdir(CACHE_DIR, { recursive: true });

    await syncTypstWasm();

    const packages = await getWorkspacePackages();
    packages.sort((a, b) => a.name.localeCompare(b.name));

    const libPackages = packages.filter(
      ({ dir }) => !/\b(apps|examples|tooling)\b/i.test(dir),
    );

    const prev = await readJson<WorkspaceEntry[]>(PACKAGES_FILE);

    if (isSamePackages(prev, libPackages)) {
      console.info("No workspace changes detected");
      return;
    }

    await atomicWrite(PACKAGES_FILE, JSON.stringify(libPackages, null, 2));

    console.info("🔄 Workspace change detected → syncing configs");

    const scopes = packages.map((p) => p.name);

    await Promise.all([
      updateVSCodeScopes(scopes),
      updateCommitlint(scopes),
      updateTsPaths(libPackages),
      execFileAsync("pnpm", ["biome", "migrate", "--write"]),
    ]);

    console.info("✅ Workspace sync complete");
  } catch (error) {
    console.error("❌ Workspace sync failed:", error);
  }
};

await main();
