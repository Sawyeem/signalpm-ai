import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
const styles = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-blue-600 text-white hover:bg-blue-700",
        outline: "border bg-white hover:bg-slate-50",
        ghost: "hover:bg-slate-100",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
export function Button({
  asChild,
  variant,
  className,
  ...props
}: ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "outline" | "ghost" | "default";
}) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={styles({ variant, className })} {...props} />;
}
