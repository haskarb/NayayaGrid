import type { Metadata } from "next";
import "./globals.css";
import { NumberFormatProvider } from "@/components/NumberFormatContext";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "NyayaGrid — Indian Court Pendency Tracker Across States & High Courts",
  description:
    "Interactive state-by-state choropleth dashboard tracking pending civil & criminal cases, case age buckets, judge vacancies, and High Court backlogs across India.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=JetBrains+Mono:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#14213D]">
        <NumberFormatProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="mt-12 border-t border-[#E4DFD3] bg-white/70 py-6 text-xs text-slate-600">
            <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-4 sm:flex-row sm:items-center sm:px-6">
              <div>
                <span className="font-semibold text-[#14213D]">NyayaGrid</span>{" "}
                — Public judicial pendency analytics across 28 States, 8 Union
                Territories, and 25 High Courts.
              </div>
              <div className="text-slate-500">
                Sources: National Judicial Data Grid (NJDG), Ministry of Law
                &amp; Justice disclosures, and Open Government Data (data.gov.in).
              </div>
            </div>
          </footer>
        </NumberFormatProvider>
      </body>
    </html>
  );
}
