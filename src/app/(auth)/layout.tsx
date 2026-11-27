import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-ice-soft">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-7 sm:py-12">
        {children}
      </main>
      <Footer />
    </div>
  );
}
