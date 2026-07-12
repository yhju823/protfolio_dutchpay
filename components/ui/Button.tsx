import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "danger";
  children: ReactNode;
}

export function Button({ variant = "primary", className = "", children, ...props }: ButtonProps) {
  const variants = {
    primary: "stamp-button",
    ghost: "border border-dashed border-[color:var(--line)] bg-transparent text-[color:var(--ink)] hover:bg-[color:var(--paper-2)]",
    danger: "bg-transparent text-[color:var(--stamp)] hover:bg-[rgba(216,64,47,.08)]",
  };

  return (
    <button
      className={`focus-ring min-h-11 rounded-[var(--radius-sm)] px-4 py-2 text-sm font-black transition ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
