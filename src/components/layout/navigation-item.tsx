import Link from "next/link";
import { cn } from "cn";
import type { NavItem } from "@/config/navigation";

interface NavigationItemProps {
  item: NavItem;
  active: boolean;
  onSelect?: () => void;
  disabled?: boolean;
}

export function NavigationItem({
  item,
  active,
  onSelect,
  disabled = false,
}: NavigationItemProps) {
  const Icon = item.icon;
  const baseClassName = cn(
    "relative flex min-h-11 items-center gap-3 rounded-md px-3 type-body transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    disabled &&
      "pointer-events-none bg-disabled text-disabled-foreground opacity-60",
    !disabled &&
      active &&
      "bg-selected font-semibold text-selected-foreground after:absolute after:inset-y-1.5 after:right-0 after:w-[3px] after:rounded-l-sm after:bg-primary",
    !disabled &&
      !active &&
      "font-medium text-foreground hover:bg-hover active:bg-active"
  );

  if (disabled) {
    return (
      <span aria-disabled="true" className={baseClassName}>
        <Icon className="size-[18px] shrink-0" aria-hidden="true" />
        <span className="min-w-0 truncate">{item.label}</span>
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onSelect}
      aria-current={active ? "page" : undefined}
      className={baseClassName}
    >
      <Icon
        className={cn(
          "size-[18px] shrink-0",
          active ? "text-selected-foreground" : "text-muted-foreground"
        )}
        aria-hidden="true"
      />
      <span className="min-w-0 truncate">{item.label}</span>
    </Link>
  );
}
