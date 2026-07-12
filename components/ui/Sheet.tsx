import type { ReactNode } from "react";

export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card px-1 py-4">
      <h2 className="display-font mb-3 text-[12px] font-medium uppercase tracking-[.14em] text-[color:var(--ink-dim)]">
        {title}
      </h2>
      {children}
    </section>
  );
}
