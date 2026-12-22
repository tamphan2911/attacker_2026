import type { NextConfig } from "next";

process.env.TZ ??= "Asia/Ho_Chi_Minh";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      new URL("https://uel.edu.vn/storage/tin-tuc/nam-2026/thang-9/chung-ket-attacker-2026/*"),
    ],
  },
  env: {
    TZ: "Asia/Ho_Chi_Minh",
  },
};

export default nextConfig;
