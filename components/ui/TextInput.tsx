import type { InputHTMLAttributes } from "react";

export function TextInput({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`focus-ring w-full rounded-none border-0 border-b border-dashed border-[color:var(--line)] bg-transparent px-1 py-2 text-[color:var(--ink)] placeholder:text-[color:var(--ink-dim)] ${className}`}
      {...props}
    />
  );
}
