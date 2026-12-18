import type { NextConfig } from "next";
import { execFileSync } from "node:child_process";
import { version } from "./package.json";

const getCommit = () => {
  if (process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA) {
    return process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA;
  }
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
};

const nextConfig: NextConfig = {
  env: {
    APP_VERSION: version,
    APP_COMMIT: getCommit(),
  },
  reactCompiler: true,
  // @mira/shared ships TypeScript sources.
  transpilePackages: ["@mira/shared"],
  images: {
    // Vercel Image Optimization is off: Wikimedia resizes its own thumbnails (see the loader).
    loader: "custom",
    loaderFile: "./src/utils/wikimediaImageLoader.ts",
  },
};

export default nextConfig;
