import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["bcryptjs", "nodemailer", "exceljs", "pdfkit"],
  outputFileTracingIncludes: {
    "/api/admin/abstracts/download": [
      "./src/assets/pdf/**/*",
      "./node_modules/pdfkit/js/data/**/*",
      "./node_modules/pdfkit/js/standard-fonts/**/*",
    ],
    "/api/user/confirmation-pdf": ["./src/assets/pdf/**/*"],
  },
  outputFileTracingExcludes: {
    "/api/admin/abstracts/download": [
      "./public/images/**/*",
      "./public/downloads/**/*",
      "./public/*.pdf",
    ],
    "/api/user/confirmation-pdf": [
      "./public/images/**/*",
      "./public/downloads/**/*",
      "./public/*.pdf",
    ],
  },
};

export default nextConfig;
