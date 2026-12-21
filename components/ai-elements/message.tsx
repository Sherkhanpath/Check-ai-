import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Message({
  align = "start",
  children,
}: {
  align?: "start" | "end";
  children: ReactNode;
}) {
  return (
    <div className={cn("flex w-full", align === "end" ? "justify-end" : "justify-start")}>
      <div className="max-w-[min(100%,760px)] space-y-2">{children}</div>
    </div>
  );
}

export function MessageContent({ children }: { children: ReactNode }) {
  return <div className="space-y-2">{children}</div>;
}

export function Bubble({
  align = "start",
  variant = "default",
  children,
}: {
  align?: "start" | "end";
  variant?: "default" | "muted";
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl px-4 py-3 text-sm leading-6",
        align === "end"
          ? "bg-indigo-600 text-white"
          : variant === "muted"
            ? "bg-[var(--bg)]"
            : "card !p-4",
      )}
    >
      {children}
    </div>
  );
}

export function BubbleContent({ children }: { children: ReactNode }) {
  return <div className="whitespace-pre-wrap">{children}</div>;
}
