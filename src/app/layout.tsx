import type { Metadata } from "next";
import { Montserrat, Open_Sans } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";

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
  title: {
    default: "GEOCON-2026 | Golden Jubilee Conference on Geosciences — CUSAT & NCPOR",
    template: "%s | GEOCON-2026",
  },
  description:
    "50 Years of Marine Geology at CUSAT: Advancing Earth, Ocean and Climate Sciences. Jointly organised by Department of Marine Geology and Geophysics (CUSAT) & NCPOR, Kochi, Keralam.",
  keywords: [
    "GEOCON-2026",
    "CUSAT",
    "Marine Geology",
    "Geophysics",
    "NCPOR",
    "Geosciences Conference",
    "Kochi",
    "Golden Jubilee",
    "Oceanography",
    "Polar Sciences",
  ],
  openGraph: {
    title: "GEOCON-2026 | Golden Jubilee Conference on Geosciences",
    description:
      "50 Years of Marine Geology at CUSAT: Advancing Earth, Ocean and Climate Sciences. Call for Abstracts Deadline: 5 December 2026.",
    type: "website",
    locale: "en_IN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${montserrat.variable} ${openSans.variable}`}>
      <body className="min-h-screen overflow-x-hidden antialiased bg-white text-slate-800 flex flex-col">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
