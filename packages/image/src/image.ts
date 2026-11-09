import {
  escapeTypstString,
  escapeTypstText,
  type IInputMDAST,
  type Image,
  type ImageReference,
  type IPlugin,
  type IPluginContext,
} from "@m2p/core";
import type { Node } from "unist";
import type { IImagePluginOptions, ResolvedImageData } from "./types";
import {
  decodeDataUrl,
  fetchImageBuffer,
  parseImageDimensions,
  TRANSPARENT_1X1_GIF,
} from "./utils";

const defaultOptions: IImagePluginOptions = {
  errorMode: "warn",
  timeout: 5000,
  scale: 1,
};

/**
 * Creates the `@m2p/image` plugin for compiling Markdown images into Typst PDFs.
 */
export const imagePlugin = (pluginOptions?: IImagePluginOptions): IPlugin => {
  const options: IImagePluginOptions = { ...defaultOptions, ...pluginOptions };
  const memoryCache = options.cache ?? new Map<string, ResolvedImageData>();
  const failedUrls = new Set<string>();
  const imageMap = new Map<string, string>();

  let imageCounter = 0;

  /**
   * Traverses all ASTs to download, decode, and register shadow files before compilation.
   */
  const preprocess = async (
    astInputs: IInputMDAST,
    context: IPluginContext,
  ): Promise<void> => {
    if (!context.shadowFiles) {
      context.shadowFiles = {};
    }
    const shadowFiles = context.shadowFiles;

    const urls: { url: string; node: Image | ImageReference }[] = [];
    const astDefinitions: Record<string, string> = {
      ...(context.definitions || {}),
    };

    const imageReferences: ImageReference[] = [];

    const scan = (node: unknown): void => {
      if (!node || typeof node !== "object") return;
      const n = node as {
        type?: string;
        url?: string;
        identifier?: string;
        children?: unknown[];
      };

      if (n.type === "definition" && n.identifier && n.url) {
        astDefinitions[n.identifier.toUpperCase()] = n.url.trim();
      } else if (
        n.type === "image" &&
        typeof n.url === "string" &&
        n.url.trim()
      ) {
        urls.push({ url: n.url.trim(), node: n as Image });
      } else if (n.type === "imageReference" && n.identifier) {
        imageReferences.push(n as ImageReference);
      }

      if (Array.isArray(n.children)) {
        for (const child of n.children) {
          scan(child);
        }
      }
    };

    const sections = Array.isArray(astInputs)
      ? astInputs
      : [{ ast: astInputs }];
    for (const sec of sections) {
      scan(sec.ast);
    }

    // Resolve collected image references against discovered definitions
    for (const ref of imageReferences) {
      const id = ref.identifier?.toUpperCase() || "";
      const targetUrl = astDefinitions[id];
      if (targetUrl) {
        urls.push({ url: targetUrl, node: ref });
      }
    }

    if (!context.definitions) {
      context.definitions = astDefinitions;
    } else {
      Object.assign(context.definitions, astDefinitions);
    }

    // Resolve unique URLs concurrently
    const uniqueItems = new Map<string, Image | ImageReference>();
    for (const item of urls) {
      if (!uniqueItems.has(item.url)) {
        uniqueItems.set(item.url, item.node);
      }
    }

    await Promise.all(
      Array.from(uniqueItems.entries()).map(async ([src, node]) => {
        // Skip if already mapped
        if (imageMap.has(src)) return;

        // Check cache
        if (memoryCache.has(src)) {
          const cached = memoryCache.get(src);
          if (cached) {
            const virtualPath =
              cached.virtualPath ||
              `/images/img_${imageCounter++}.${cached.ext}`;
            shadowFiles[virtualPath] = cached.data;
            imageMap.set(src, virtualPath);
            return;
          }
        }

        try {
          // Custom resolver if configured
          if (options.imageResolver) {
            const result = await options.imageResolver(src, options, node);
            if ("isError" in result && result.isError) {
              throw (
                result.error ||
                new Error(result.errorReason || "Image resolver failed")
              );
            }
            if ("data" in result) {
              const virtualPath =
                result.virtualPath ||
                `/images/img_${imageCounter++}.${result.ext}`;
              shadowFiles[virtualPath] = result.data;
              imageMap.set(src, virtualPath);
              memoryCache.set(src, { ...result, virtualPath });
              return;
            }
          }

          if (src.startsWith("data:image/")) {
            const decoded = decodeDataUrl(src);
            if (!decoded) {
              throw new Error(
                `Failed to decode base64 data URL: ${src.slice(0, 30)}...`,
              );
            }
            const virtualPath = `/images/img_${imageCounter++}.${decoded.ext}`;
            shadowFiles[virtualPath] = decoded.data;
            imageMap.set(src, virtualPath);
            memoryCache.set(src, {
              data: decoded.data,
              ext: decoded.ext,
              virtualPath,
            });
            return;
          }

          if (src.startsWith("http://") || src.startsWith("https://")) {
            const fetched = await fetchImageBuffer(src, {
              timeout: options.timeout,
              headers: options.headers,
            });
            const virtualPath = `/images/img_${imageCounter++}.${fetched.ext}`;
            shadowFiles[virtualPath] = fetched.data;
            imageMap.set(src, virtualPath);
            memoryCache.set(src, {
              data: fetched.data,
              ext: fetched.ext,
              virtualPath,
            });
            return;
          }
        } catch (error) {
          failedUrls.add(src);

          if (options.errorMode === "throw") {
            throw error;
          }

          if (options.errorMode === "placeholder") {
            if (options.placeholder) {
              try {
                let placeholderData: {
                  data: Uint8Array;
                  ext: "png" | "jpg" | "gif" | "svg";
                } | null = null;
                if (options.placeholder.startsWith("data:image/")) {
                  placeholderData = decodeDataUrl(options.placeholder);
                } else if (
                  options.placeholder.startsWith("http://") ||
                  options.placeholder.startsWith("https://")
                ) {
                  placeholderData = await fetchImageBuffer(
                    options.placeholder,
                    {
                      timeout: options.timeout,
                      headers: options.headers,
                    },
                  );
                }
                if (placeholderData) {
                  const virtualPath = `/images/img_${imageCounter++}.${placeholderData.ext}`;
                  shadowFiles[virtualPath] = placeholderData.data;
                  imageMap.set(src, virtualPath);
                  return;
                }
              } catch {
                // Fall back to 1x1 transparent GIF below
              }
            }

            // Fallback 1x1 transparent GIF
            const virtualPath = `/images/img_${imageCounter++}.gif`;
            shadowFiles[virtualPath] = TRANSPARENT_1X1_GIF;
            imageMap.set(src, virtualPath);
          }
        }
      }),
    );
  };

  /**
   * Translates MDAST image and imageReference nodes into Typst #image(...) markup.
   */
  const inline = (node: Node, context: IPluginContext): string | undefined => {
    if (node.type !== "image" && node.type !== "imageReference") {
      return undefined;
    }

    let rawUrl = "";
    let rawAlt: string | null = null;
    const nodeData = (node as { data?: Record<string, unknown> }).data;

    if (node.type === "image") {
      const img = node as Image;
      rawUrl = img.url?.trim() || "";
      rawAlt = img.alt || null;
    } else {
      const imgRef = node as ImageReference;
      rawAlt = imgRef.alt || null;
      const id = imgRef.identifier?.toUpperCase() || "";
      rawUrl =
        context.definitions?.[id] ||
        (context.pdfProps as { definitions?: Record<string, string> })
          ?.definitions?.[id] ||
        "";
    }

    const { cleanAlt, width, height } = parseImageDimensions(rawAlt, nodeData);

    const resolvedPath = imageMap.get(rawUrl);

    if (resolvedPath) {
      const args: string[] = [escapeTypstString(resolvedPath)];

      if (cleanAlt) {
        args.push(`alt: ${escapeTypstString(cleanAlt)}`);
      }

      const w = width || options.maxWidth;
      if (w) {
        args.push(`width: ${w}`);
      }

      const h = height || options.maxHeight;
      if (h) {
        args.push(`height: ${h}`);
      }

      if (options.fit) {
        args.push(`fit: "${options.fit}"`);
      }

      let markup = `#image(${args.join(", ")})`;
      if (options.align) {
        markup = `#align(${options.align})[${markup}]`;
      }
      return markup;
    }

    // Local filesystem image path relative to project (if not marked as failed)
    if (
      !failedUrls.has(rawUrl) &&
      rawUrl &&
      !rawUrl.startsWith("http://") &&
      !rawUrl.startsWith("https://") &&
      !rawUrl.startsWith("data:")
    ) {
      const args: string[] = [escapeTypstString(rawUrl)];
      if (cleanAlt) {
        args.push(`alt: ${escapeTypstString(cleanAlt)}`);
      }
      const w = width || options.maxWidth;
      if (w) args.push(`width: ${w}`);
      const h = height || options.maxHeight;
      if (h) args.push(`height: ${h}`);
      if (options.fit) args.push(`fit: "${options.fit}"`);

      let markup = `#image(${args.join(", ")})`;
      if (options.align) {
        markup = `#align(${options.align})[${markup}]`;
      }
      return markup;
    }

    // Handling failed or unmapped images
    if (options.errorMode === "silent") {
      return "";
    }

    // Default "warn" fallback
    const label = cleanAlt || rawUrl || "Image";
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
      return `#link(${escapeTypstString(rawUrl)})[#text(fill: rgb("#2563eb"))[🖼 ${escapeTypstText(label)}]]`;
    }
    return `[🖼 ${escapeTypstText(label)}]`;
  };

  return {
    name: "@m2p/image",
    preprocess,
    inline,
  };
};
