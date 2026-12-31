#!/usr/bin/env node

import { realpathSync, watch } from "node:fs";
import { writeFile } from "node:fs/promises";
import { basename, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createLogger,
  findProjectRoot,
  isCLI,
  resolveConfig,
} from "@turboforge/cli-kit";
import { DEFAULT_CONFIG, type ToPdfFileOptions, toPdfFile } from "./shared";

/**
 * CLI-specific options extending {@link ToPdfFileOptions}.
 */
export interface CliOptions extends ToPdfFileOptions {
  /** Show help message */
  help?: boolean;
  /** Initialize a default `md2pdf.config.json` file */
  init?: boolean;
  /** Path to a custom configuration file */
  config?: string;
  /** Show CLI version */
  version?: boolean;
}

const VALUE_FLAGS: Record<string, keyof CliOptions> = {
  "--log-level": "logLevel",
  "--output": "output",
  "-o": "output",
  "--title": "title",
  "-t": "title",
  "--author": "author",
  "-a": "author",
  "--description": "description",
  "-d": "description",
  "--subject": "subject",
  "--lang": "lang",
  "--paper": "paper",
  "--width": "width",
  "--height": "height",
  "--orientation": "orientation",
  "--margin": "margin",
  "--font-dir": "fontDir",
  "--config": "config",
  "-c": "config",
};

const assignValueOption = (
  options: Partial<CliOptions>,
  key: keyof CliOptions,
  value: string,
): void => {
  if (key === "orientation") {
    if (value === "portrait" || value === "landscape") {
      options.orientation = value;
    }
    return;
  }
  (options as Record<string, unknown>)[key] = value;
};

/**
 * Parses raw CLI arguments into {@link CliOptions}.
 *
 * @param args - Argument list (defaults to `process.argv.slice(2)`)
 * @returns Parsed CLI options
 */
export const parseArgs = (args: string[]): Partial<CliOptions> => {
  const options: Partial<CliOptions> = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const eqIndex = arg.indexOf("=");
    const flag = eqIndex === -1 ? arg : arg.slice(0, eqIndex);
    const inlineValue = eqIndex === -1 ? undefined : arg.slice(eqIndex + 1);

    if (flag === "--help" || flag === "-h") {
      options.help = true;
    } else if (flag === "--version" || flag === "-v") {
      options.version = true;
    } else if (flag === "--debug" || flag === "--verbose") {
      options.debug = true;
      options.logLevel = "debug";
    } else if (flag === "--watch" || flag === "-w") {
      options.watch = true;
    } else if (flag === "--init" || flag === "-i") {
      options.init = true;
      if (inlineValue !== undefined) {
        options.config = inlineValue;
      } else if (args[i + 1] && !args[i + 1].startsWith("-")) {
        options.config = args[++i];
      }
    } else if (flag === "--columns") {
      const raw = inlineValue ?? args[++i];
      const parsed = Number.parseInt(raw, 10);
      if (!Number.isNaN(parsed) && parsed > 0) {
        options.columns = parsed;
      }
    } else if (flag === "--keywords") {
      const raw = inlineValue ?? args[++i];
      if (raw !== undefined) {
        options.keywords = raw
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
      }
    } else if (flag === "--pdf-standard") {
      const raw = inlineValue ?? args[++i];
      if (raw !== undefined) {
        const standards = raw
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean) as CliOptions["pdfStandards"];
        options.pdfStandards = [
          ...(options.pdfStandards ?? []),
          ...(standards ?? []),
        ];
      }
    } else if (flag in VALUE_FLAGS) {
      const val = inlineValue ?? args[++i];
      if (val !== undefined) {
        assignValueOption(options, VALUE_FLAGS[flag], val);
      }
    } else if (!arg.startsWith("-") && !options.input) {
      options.input = arg;
    }
  }

  return options;
};

/**
 * Prints the CLI usage and options help text to stdout.
 */
export const showHelp = (): void => {
  console.log(`
Usage:
  $ md2pdf <input.md> [options]
  $ m2p <input.md> [options]

Arguments:
  <input.md>                  Path to Markdown file to convert

Options:
  -o, --output <file>         Output PDF file path (default: <input>.pdf)
      --paper <size>          Paper size preset (a4, us-letter, a5, etc.)
      --width <length>        Custom page width (e.g. 210mm, 8.5in)
      --height <length>       Custom page height (e.g. 297mm, 11in)
      --orientation <dir>     Page orientation (portrait | landscape)
      --margin <length>       Page margins (e.g. 2.5cm, 1in)
      --columns <number>      Number of layout columns (default: 1)
      --font-dir <dir>        Directory of .ttf/.otf/.ttc/.otc fonts to preload
  -t, --title <title>         Document title (metadata)
  -a, --author <author>       Document author (metadata)
  -d, --description <desc>    Document description (metadata)
      --subject <subject>     Document subject (metadata)
  -w, --watch                 Watch input file and recompile on changes
  -c, --config <file>         Use custom configuration file (md2pdf.config.*)
  -i, --init [file]           Create default config file (md2pdf.config.json)
      --debug                 Enable verbose debug logging
      --log-level <level>     Set log severity (debug, info, warn, error)
  -h, --help                  Show this help message
  -v, --version               Show version number
`);
};

/**
 * Main CLI entry point.
 *
 * @param args - CLI arguments (defaults to `process.argv.slice(2)`)
 */
export const main = async (
  args: string[] = process.argv.slice(2),
): Promise<void> => {
  const {
    help,
    init,
    version,
    config: configFile,
    ...cliArgs
  } = parseArgs(args);

  if (help) {
    showHelp();
    return;
  }

  if (version) {
    console.log("@m2p/cli v0.0.0");
    return;
  }

  if (init) {
    const targetFile = configFile || "md2pdf.config.json";
    const projectRoot = await findProjectRoot();
    const targetPath = resolve(projectRoot, targetFile);
    await writeFile(targetPath, JSON.stringify(DEFAULT_CONFIG, null, 2));
    const logger = createLogger({ level: "info", name: "md2pdf" });
    logger.info(`Created default config file at ${targetFile}`);
    return;
  }

  const config = await resolveConfig<CliOptions>({
    name: "md2pdf",
    defaults: DEFAULT_CONFIG,
    cliArgs,
    configFile,
  });

  await toPdfFile(config);

  if (config.watch && config.input) {
    const inputPath = resolve(config.input);
    const logger = createLogger({
      level: config.debug ? "debug" : (config.logLevel ?? "info"),
      name: "md2pdf",
    });
    logger.info(`Watching ${inputPath} for changes...`);

    let timer: ReturnType<typeof setTimeout> | undefined;
    const watcher = watch(inputPath, () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void toPdfFile(config);
      }, 150);
    });

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      watcher.close();
    };
    process.once("SIGINT", cleanup);
    process.once("SIGTERM", cleanup);
  }
};

/**
 * Determines whether the current process was invoked directly as a CLI binary.
 */
export const isInvokedAsCli = (): boolean => {
  if (typeof process === "undefined" || !process.argv?.[1]) return false;
  if (process.env["VITEST"] || process.env["NODE_ENV"] === "test") return false;

  try {
    if (typeof isCLI === "function" && isCLI(import.meta.url)) {
      return true;
    }
  } catch {}

  try {
    const rawArgv = process.argv[1];
    let resolvedArgv = rawArgv;
    try {
      resolvedArgv = realpathSync(rawArgv);
    } catch {}

    const normalizedArgv = resolvedArgv.replace(/\\/g, "/").toLowerCase();
    const selfPath = fileURLToPath(import.meta.url)
      .replace(/\\/g, "/")
      .toLowerCase();
    if (normalizedArgv === selfPath) return true;

    const binNames = new Set(["cli", "m2p", "md2pdf", "md2pdf-node"]);
    const base = basename(
      normalizedArgv,
      extname(normalizedArgv),
    ).toLowerCase();
    if (binNames.has(base)) return true;
    if (
      normalizedArgv.endsWith("/cli.mjs") ||
      normalizedArgv.endsWith("/cli.js") ||
      normalizedArgv.endsWith("/cli.ts")
    ) {
      return true;
    }
  } catch {}

  return false;
};

if (isInvokedAsCli()) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
