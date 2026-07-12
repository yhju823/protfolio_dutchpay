export function MakerFooter({ className = "" }: { className?: string }) {
  return (
    <p className={`display-font text-center text-[10px] leading-5 tracking-[.08em] text-[color:var(--ink-dim)] ${className}`}>
      made by 주영현 · yhju.dev@gmail.com
    </p>
  );
}
