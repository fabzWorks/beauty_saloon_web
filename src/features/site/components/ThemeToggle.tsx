import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const getStoredTheme = (): Theme | null => {
      try {
        const stored = localStorage.getItem("theme");
        return stored === "dark" || stored === "light" ? stored : null;
      } catch {
        return null;
      }
    };
    const apply = (next: Theme) => {
      root.classList.toggle("dark", next === "dark");
      root.dataset["theme"] = next;
      root.style.colorScheme = next;
      setTheme(next);
      window.dispatchEvent(new Event("lush-theme-change"));
    };

    const syncFromDocument = () => {
      setTheme(root.classList.contains("dark") ? "dark" : "light");
    };
    const syncStorage = (event: StorageEvent) => {
      if (event.key !== "theme") return;
      const stored = getStoredTheme();
      apply(stored ?? (media.matches ? "dark" : "light"));
    };

    apply(getStoredTheme() ?? (media.matches ? "dark" : "light"));

    const syncSystemTheme = () => {
      if (!getStoredTheme()) apply(media.matches ? "dark" : "light");
    };
    media.addEventListener("change", syncSystemTheme);
    window.addEventListener("lush-theme-change", syncFromDocument);
    window.addEventListener("storage", syncStorage);
    return () => {
      media.removeEventListener("change", syncSystemTheme);
      window.removeEventListener("lush-theme-change", syncFromDocument);
      window.removeEventListener("storage", syncStorage);
    };
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    const root = document.documentElement;
    root.classList.toggle("dark", next === "dark");
    root.dataset["theme"] = next;
    root.style.colorScheme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Keep the selected theme active for this visit if storage is unavailable.
    }
    window.dispatchEvent(new Event("lush-theme-change"));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle light and dark theme"
      aria-pressed={theme === "dark"}
      className={`inline-flex size-11 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-accent ${className}`}
    >
      <Sun className="size-5 dark:hidden" aria-hidden />
      <Moon className="hidden size-5 dark:block" aria-hidden />
    </button>
  );
}
