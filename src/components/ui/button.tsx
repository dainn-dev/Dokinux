import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

import { cn } from "../../lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        primary: "bg-[var(--accent)] px-3 py-2 text-white hover:bg-[var(--accent-strong)]",
        secondary: "border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--text)] hover:bg-[var(--surface-hover)]",
        ghost: "px-2 py-2 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]",
      },
      size: { default: "h-9", icon: "size-9 p-0" },
    },
    defaultVariants: { variant: "secondary", size: "default" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ asChild, className, size, variant, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(buttonVariants({ size, variant }), className)} {...props} />;
}
