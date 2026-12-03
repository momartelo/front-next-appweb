"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import Link from "next/link";

const emptySubscribe = () => () => {};

function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export default function Nav() {
  const { theme, setTheme, systemTheme } = useTheme();
  const mounted = useIsMounted();

  const currentTheme = theme === "system" ? systemTheme : theme;

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200/80 bg-[#f9fcf3]/90 backdrop-blur-xl dark:border-neutral-800 dark:bg-gray-950/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        {/* Marca */}
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-xl text-white shadow-sm">
            📊
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold sm:text-base">
              Dashboard Económico
            </span>
            <span className="block text-xs text-gray-500 dark:text-gray-400">
              Indicadores argentinos
            </span>
          </span>
        </Link>

        {/* Selector de tema */}
        {mounted && (
          <button
            type="button"
            onClick={() => setTheme(currentTheme === "dark" ? "light" : "dark")}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition focus:outline-none focus-visible:outline-none ${
              currentTheme === "dark"
                ? "bg-sky-600 text-sky-300 "
                : "bg-blue-800 text-white "
            }`}
            aria-label="Cambiar tema"
            title={
              currentTheme === "dark"
                ? "Cambiar a modo claro"
                : "Cambiar a modo oscuro"
            }
          >
            {currentTheme === "dark" ? "☀️" : "🌙"}
          </button>
        )}
      </div>
    </header>
  );
}