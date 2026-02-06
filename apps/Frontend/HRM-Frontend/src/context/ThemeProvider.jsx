import React, { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext({
  theme: "light",
  toggle: () => {},
});

export const ThemeProvider = ({ children }) => {
  // initialize from html class if present (set by index.html script)
  const initialTheme = document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
  const [theme, setTheme] = useState(initialTheme);

  // keep html.classList & localStorage in sync
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [theme]);

  // optional: react to system changes if user hasn't manually set a preference
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => {
      const stored = localStorage.getItem("theme");
      if (stored) return; // user preference wins
      setTheme(e.matches ? "dark" : "light");
    };
    if (media && media.addEventListener)
      media.addEventListener("change", handler);
    else if (media && media.addListener) media.addListener(handler);
    return () => {
      if (media && media.removeEventListener)
        media.removeEventListener("change", handler);
      else if (media && media.removeListener) media.removeListener(handler);
    };
  }, []);

  const toggle = () => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
