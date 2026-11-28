import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
