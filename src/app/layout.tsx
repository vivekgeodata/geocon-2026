import type { Metadata, Viewport } from "next";
import { Montserrat, Open_Sans } from "next/font/google";
import "./globals.css";
import { SITE_CONFIG } from "@/config/site";
import { BRAND_ASSETS } from "@/config/brand";
import { getSiteSettings } from "@/lib/settings";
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

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const deadlineLabel = settings.importantDates.abstractDeadlineLabel;

  return {
    metadataBase: new URL(SITE_CONFIG.siteUrl),
    title: {
      default: `${SITE_CONFIG.shortName} | ${SITE_CONFIG.fullName} — CUSAT, NCPOR, INCOIS & NCESS`,
      template: `%s | ${SITE_CONFIG.shortName}`,
    },
    description: `${SITE_CONFIG.tagline}. ${SITE_CONFIG.organiserLines.label}: ${SITE_CONFIG.organiserLines.department}, ${SITE_CONFIG.organiserLines.subUnits.join(" | ")}, ${SITE_CONFIG.organiserLines.university}, NCPOR, INCOIS & NCESS.`,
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
      description: `${SITE_CONFIG.tagline}. Call for Abstracts Deadline: ${deadlineLabel}.`,
      type: "website",
      locale: "en_IN",
      images: [
        {
          url: BRAND_ASSETS.ogImage.path,
          width: BRAND_ASSETS.ogImage.width,
          height: BRAND_ASSETS.ogImage.height,
          alt: BRAND_ASSETS.ogImage.alt,
        },
      ],
    },
  };
}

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
