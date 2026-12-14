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
        variant="ghost"
        size="icon"
        aria-label="Toggle color theme"
        className="min-h-11 min-w-11 md:min-h-9 md:min-w-9"
        disabled
      >
        <Sun className="size-4" aria-hidden="true" />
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
      variant="ghost"
      size="icon"
      onClick={cycleTheme}
      aria-label={label}
      title={label}
      className="min-h-11 min-w-11 text-muted-foreground hover:text-foreground md:min-h-9 md:min-w-9"
    >
      {theme === "system" ? (
        <Monitor className="size-4" aria-hidden="true" />
      ) : resolvedTheme === "dark" ? (
        <Moon className="size-4" aria-hidden="true" />
      ) : (
        <Sun className="size-4" aria-hidden="true" />
      )}
    </Button>
  );
}
