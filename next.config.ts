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
    "/api/admin/email-campaigns/**": [
      "./assets/email/GEOCON-2026_Schedule.pdf",
      "./src/assets/pdf/geocon-white-520.png",
    ],
    "/api/admin/invitations/**": [
      "./assets/email/GEOCON-2026_Schedule.pdf",
      "./src/assets/pdf/geocon-white-520.png",
    ],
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
    "/api/admin/email-campaigns/**": [
      "./public/images/**/*",
      "./public/downloads/**/*",
      "./public/*.pdf",
    ],
    "/api/admin/invitations/**": [
      "./public/images/**/*",
      "./public/downloads/**/*",
      "./public/*.pdf",
    ],
  },
};

export default nextConfig;
