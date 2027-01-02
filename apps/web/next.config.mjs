import { createMDX } from "fumadocs-mdx/next";

/** Detect GitHub Actions */
const isGitHubActions = process.env.GITHUB_ACTIONS === "true";
const skipDocs = Boolean(process.env.SKIP_DOCS);
const docsCollectionTarget = skipDocs
  ? "./src/lib/docs-dummy.ts"
  : "./src/lib/docs-full.ts";

const withMDX = createMDX();

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://cdn.jsdelivr.net https://raw.githubusercontent.com https://fonts.googleapis.com https://fonts.gstatic.com https://api.github.com https://md2pdf.mayankchaudhari.com https://api.web3forms.com",
  "worker-src 'self' blob:",
  "frame-src 'self' blob:",
  "object-src 'self' blob:",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join("; ");

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  trailingSlash: true,
  turbopack: {
    resolveAlias: {
      "@/lib/docs-collection": docsCollectionTarget,
    },
  },
  serverExternalPackages: [
    "sharp",
    "linkedom",
    "beautiful-mermaid",
    "@m2p/image-node",
    "@napi-rs/canvas",
    "@m2p/chartjs-node",
  ],
  typescript: {
    ignoreBuildErrors: Boolean(process.env.VERCEL),
  },
  images: {
    unoptimized: true,
  },
  ...(!isGitHubActions && {
    async headers() {
      return [
        {
          source: "/:path*",
          headers: [
            {
              key: "Content-Security-Policy",
              value: contentSecurityPolicy,
            },
          ],
        },
        {
          source: "/fonts/:path*",
          headers: [
            {
              key: "Cache-Control",
              value: "public, max-age=31536000, immutable",
            },
          ],
        },
        {
          source: "/wasm/:path*",
          headers: [
            {
              key: "Cache-Control",
              value: "public, max-age=31536000, immutable",
            },
          ],
        },
        {
          source: "/_next/static/:path*",
          headers: [
            {
              key: "Cache-Control",
              value: "public, max-age=31536000, immutable",
            },
          ],
        },
      ];
    },
  }),
  ...(isGitHubActions && {
    // basePath: "/turboforge", // we are publishing to https://turboforge.js.org/ -- so remove basePath
    output: "export",
  }),
};

export default withMDX(config);
