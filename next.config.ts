import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["bcryptjs", "nodemailer", "exceljs", "pdfkit"],
};

export default nextConfig;
