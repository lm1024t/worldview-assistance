import type { NextConfig } from "next";

// GitHub Pages 项目页面需要 basePath = "/仓库名"
// 自定义域名或用户页面 (username.github.io) 则不需要
// 通过环境变量 NEXT_PUBLIC_BASE_PATH 动态设置
const repo = process.env.NEXT_PUBLIC_REPO_NAME || "";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || (repo ? `/${repo}` : "");

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
