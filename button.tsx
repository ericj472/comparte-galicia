import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

const buttonVariants = cva(
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine disabled:cursor-not-allowed disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "bg-pine text-foam hover:bg-pine-deep",
        surface: "border border-line bg-surface text-ink hover:bg-pine-soft",
        clay: "bg-clay text-foam hover:opacity-90",
        quiet: "bg-transparent text-pine hover:bg-pine-soft",
      },
      full: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: { variant: "primary", full: false },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, full, asChild, type = "button", ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={buttonVariants({ variant, full, className })} type={asChild ? undefined : type} {...props} />;
}

export const fieldClass =
  "mt-1.5 w-full rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none transition-colors duration-200 placeholder:text-muted focus:border-pine";
