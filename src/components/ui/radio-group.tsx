"use client";

import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { cn } from "@/lib/utils";

function RadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive>) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

export interface RadioItemProps
  extends React.ComponentProps<typeof RadioPrimitive.Root> {
  label: string;
  description?: string;
}

function RadioItem({
  className,
  label,
  description,
  id,
  ...props
}: RadioItemProps) {
  const generatedId = React.useId();
  const controlId = id ?? generatedId;

  return (
    <label
      htmlFor={controlId}
      className={cn(
        "flex min-h-10 cursor-pointer items-start gap-2.5 rounded-md p-1.5 text-sm text-foreground transition-colors hover:bg-secondary/60 select-none",
        className
      )}
    >
      <RadioPrimitive.Root
        id={controlId}
        data-slot="radio"
        className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-input bg-card transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[checked]:border-primary"
        {...props}
      >
        <RadioPrimitive.Indicator className="size-2.5 rounded-full bg-primary" />
      </RadioPrimitive.Root>
      <span className="flex flex-col gap-0.5">
        <span className="font-medium leading-snug">{label}</span>
        {description ? (
          <span className="text-xs leading-relaxed text-muted-foreground">
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}

export { RadioGroup, RadioItem };
