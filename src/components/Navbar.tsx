"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale, Map, Landmark, Database, Layers } from "lucide-react";
import { useNumberFormat } from "./NumberFormatContext";

const NAV_ITEMS = [
  { href: "/", label: "India Map", icon: Map },
  { href: "/stages", label: "Case Stages", icon: Layers },
  { href: "/high-courts", label: "High Courts", icon: Landmark },
  { href: "/pipeline", label: "Data Pipeline", icon: Database },
];

export function Navbar() {
  const pathname = usePathname();
  const { style, setStyle } = useNumberFormat();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DFD3] bg-[#F7F5F0]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14213D] text-amber-300 shadow-sm transition-transform group-hover:scale-105">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-serif-display text-xl font-bold tracking-tight text-[#14213D]">
                NyayaGrid
              </span>
              <span className="hidden rounded-full border border-amber-300/80 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-900 sm:inline-block">
                India Courts Tracker
              </span>
            </div>
            <p className="text-xs text-slate-600">
              State &amp; UT Judicial Pendency Monitor (28 States · 8 UTs · 25 High Courts)
            </p>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <nav className="flex items-center rounded-xl border border-[#E4DFD3] bg-white p-1 shadow-xs">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/" || pathname.startsWith("/states/")
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                    isActive
                      ? "bg-[#14213D] text-white shadow-xs"
                      : "text-slate-600 hover:bg-[#F7F5F0] hover:text-[#14213D]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div
            className="flex items-center rounded-xl border border-[#E4DFD3] bg-white p-1 shadow-xs"
            title="Switch between Indian (Crore/Lakh) and International (Million/Thousand) numbering"
          >
            <button
              type="button"
              onClick={() => setStyle("indian")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                style === "indian"
                  ? "bg-amber-100 text-amber-950"
                  : "text-slate-500 hover:text-[#14213D]"
              }`}
            >
              Cr / L
            </button>
            <button
              type="button"
              onClick={() => setStyle("international")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                style === "international"
                  ? "bg-amber-100 text-amber-950"
                  : "text-slate-500 hover:text-[#14213D]"
              }`}
            >
              M / K
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
