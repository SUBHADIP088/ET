"use client";

import { createContext, useContext, useEffect, useState } from "react";

type ThemeContextType = {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (enabled: boolean) => void;
  isColorGrade: boolean;
  toggleColorGrade: () => void;
  setColorGrade: (enabled: boolean) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Default to Midnight Fintech Dark Mode across all pages
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isColorGrade, setIsColorGrade] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const savedColorGrade = localStorage.getItem("colorGrade");

    // Default to dark unless user explicitly chose "light"
    const darkEnabled = savedTheme !== "light";
    const colorGradeEnabled = savedColorGrade === "true";

    setIsDarkMode(darkEnabled);
    setIsColorGrade(colorGradeEnabled);

    document.documentElement.classList.toggle("dark", darkEnabled);
    document.documentElement.classList.toggle("color-grade", colorGradeEnabled);
  }, []);

  const setDarkMode = (enabled: boolean) => {
    setIsDarkMode(enabled);
    document.documentElement.classList.toggle("dark", enabled);
    localStorage.setItem("theme", enabled ? "dark" : "light");
  };

  const toggleDarkMode = () => {
    setDarkMode(!isDarkMode);
  };

  const setColorGrade = (enabled: boolean) => {
    setIsColorGrade(enabled);
    document.documentElement.classList.toggle("color-grade", enabled);
    localStorage.setItem("colorGrade", enabled ? "true" : "false");
  };

  const toggleColorGrade = () => {
    setColorGrade(!isColorGrade);
  };

  return (
    <ThemeContext.Provider
      value={{
        isDarkMode,
        toggleDarkMode,
        setDarkMode,
        isColorGrade,
        toggleColorGrade,
        setColorGrade,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
