import type { Metadata, Viewport } from "next";
import { Montserrat, Open_Sans } from "next/font/google";
import "./globals.css";
import { SITE_CONFIG } from "@/config/site";
import { ToastProvider } from "@/components/ui/ToastProvider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-open-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.siteUrl),
  title: {
    default: `${SITE_CONFIG.shortName} | ${SITE_CONFIG.fullName} — CUSAT, NCPOR, INCOIS & NCESS`,
    template: `%s | ${SITE_CONFIG.shortName}`,
  },
  description: `${SITE_CONFIG.tagline}. Jointly organised by ${SITE_CONFIG.organisers[0]}, CUSAT, NCPOR, INCOIS & NCESS, Kochi, Keralam.`,
  keywords: [
    SITE_CONFIG.shortName,
    "CUSAT",
    "Marine Geology",
    "Geophysics",
    "NCPOR",
    "INCOIS",
    "NCESS",
    "Geosciences Conference",
    "Kochi",
    "Golden Jubilee",
    "Oceanography",
    "Polar Sciences",
  ],
  openGraph: {
    title: `${SITE_CONFIG.shortName} | ${SITE_CONFIG.fullName}`,
    description: `${SITE_CONFIG.tagline}. Call for Abstracts Deadline: ${SITE_CONFIG.defaultDeadlineLabel}.`,
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/images/brand/og-image.png",
        width: 1200,
        height: 630,
        alt: SITE_CONFIG.brandLogoAlt,
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${montserrat.variable} ${openSans.variable}`}>
      <body className="min-h-[100dvh] overflow-x-hidden antialiased bg-white text-slate-800 flex flex-col">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
