import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium leading-5 whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        neutral:
          "border-border bg-secondary text-secondary-foreground",
        info:
          "border-border bg-info text-info-foreground",
        success:
          "border-success-foreground/20 bg-success text-success-foreground",
        warning:
          "border-warning-foreground/20 bg-warning text-warning-foreground",
        danger:
          "border-danger-foreground/20 bg-danger text-danger-foreground",
        teal:
          "border-primary/25 bg-accent text-accent-foreground",
        /** @deprecated Phase 12.2.2 alias mapped to Deep Teal */
        brass:
          "border-primary/25 bg-accent text-accent-foreground",
        outline:
          "border-border bg-transparent text-foreground",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
