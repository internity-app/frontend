"use client";

import React, { createContext, useContext, useState } from "react";

interface LayoutContextType {
  headerTitle: string;
  setHeaderTitle: (title: string) => void;
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

export function LayoutProvider({ children }: { children: React.ReactNode }) {
  const [headerTitle, setHeaderTitle] = useState("");

  return (
    <LayoutContext.Provider value={{ headerTitle, setHeaderTitle }}>
      {children}
    </LayoutContext.Provider>
  );
}

export function useLayout() {
  const context = useContext(LayoutContext);
  if (context === undefined) {
    throw new Error("useLayout must be used within a LayoutProvider");
  }
  return context;
}
