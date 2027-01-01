import type { ReactNode } from "react";

export const Chip = ({
  on,
  count,
  onClick,
  className = "px-3",
  children,
}: {
  on: boolean;
  count: number;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={onClick}
    className={`focus-visible:outline-focus flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 pointer-coarse:min-h-11 ${on ? "border-accent bg-accent text-surface" : "border-line-strong bg-surface hover:border-accent"} ${className}`}
  >
    {children} <span className="text-xs font-normal tabular-nums">{count}</span>
  </button>
);
