import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["bcryptjs", "nodemailer", "exceljs", "pdfkit"],
  outputFileTracingIncludes: {
    "/api/admin/abstracts/download": [
      "./public/fonts/**/*",
      "./public/images/brand/**/*",
      "./node_modules/pdfkit/js/data/**/*",
    ],
    "/api/user/confirmation-pdf": ["./public/images/brand/**/*"],
  },
};

export default nextConfig;
