"use client";

import * as React from "react";
import { useTheme } from "@/components/providers/theme-provider";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const cycleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("system");
    else setTheme("light");
  };

  if (!mounted) {
    return (
      <Button
        variant="outline"
        size="icon"
        aria-label="Toggle color theme"
        className="min-h-11 min-w-11 md:min-h-10 md:min-w-10"
        disabled
      >
        <Sun className="size-5" aria-hidden="true" />
      </Button>
    );
  }

  const label =
    theme === "system"
      ? `Theme: System (${resolvedTheme === "dark" ? "Dark" : "Light"}). Click to switch to Light.`
      : theme === "dark"
        ? "Theme: Dark. Click to switch to System."
        : "Theme: Light. Click to switch to Dark.";

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={cycleTheme}
      aria-label={label}
      title={label}
      className="min-h-11 min-w-11 md:min-h-10 md:min-w-10"
    >
      {theme === "system" ? (
        <Monitor className="size-5" aria-hidden="true" />
      ) : resolvedTheme === "dark" ? (
        <Moon className="size-5" aria-hidden="true" />
      ) : (
        <Sun className="size-5" aria-hidden="true" />
      )}
    </Button>
  );
}
