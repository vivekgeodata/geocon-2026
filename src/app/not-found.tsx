import Link from "next/link";
import { Compass, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-navy text-white flex items-center justify-center px-6 py-16">
      <div className="max-w-lg w-full text-center space-y-6 bg-navy-light/50 border border-white/10 rounded-3xl p-10 shadow-2xl">
        <div className="mx-auto w-20 h-20 rounded-full bg-gold/15 border-2 border-gold flex items-center justify-center">
          <Compass className="w-10 h-10 text-gold" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-heading font-bold tracking-[0.25em] uppercase text-gold">
            404 · Coordinates Not Found
          </p>
          <h1 className="text-4xl font-heading font-extrabold text-white">
            Page Not Found
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            The page you are looking for does not exist or may have moved within the
            GEOCON-2026 Golden Jubilee Conference portal.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gold text-navy font-heading font-bold text-sm hover:bg-gold-light transition"
          >
            <Home className="w-4 h-4" />
            Return Home
          </Link>
          <Link
            href="/themes"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/25 text-white font-heading font-semibold text-sm hover:bg-white/10 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Explore Themes
          </Link>
        </div>
      </div>
    </div>
  );
}
