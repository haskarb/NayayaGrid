"use client";

import React, { createContext, useContext, useState } from "react";
import {
  formatCompact,
  formatExact,
  NumberFormatStyle,
} from "@/lib/format";

interface NumberFormatContextValue {
  style: NumberFormatStyle;
  setStyle: (style: NumberFormatStyle) => void;
  toggleStyle: () => void;
  fmtCompact: (n: number) => string;
  fmtExact: (n: number) => string;
}

const NumberFormatContext = createContext<NumberFormatContextValue | null>(null);

export function NumberFormatProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [style, setStyle] = useState<NumberFormatStyle>("indian");

  const value: NumberFormatContextValue = {
    style,
    setStyle,
    toggleStyle: () =>
      setStyle((prev) => (prev === "indian" ? "international" : "indian")),
    fmtCompact: (n: number) => formatCompact(n, style),
    fmtExact: (n: number) => formatExact(n, style),
  };

  return (
    <NumberFormatContext.Provider value={value}>
      {children}
    </NumberFormatContext.Provider>
  );
}

export function useNumberFormat() {
  const ctx = useContext(NumberFormatContext);
  if (!ctx) {
    throw new Error("useNumberFormat must be used within NumberFormatProvider");
  }
  return ctx;
}
