import type { ReactNode } from "react";

export default function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "red" | "amber" }) {
  const toneClass = tone === "green" ? "badge-green" : tone === "red" ? "badge-red" : tone === "amber" ? "badge-amber" : "";
  return <span className={`badge ${toneClass}`}>{children}</span>;
}
