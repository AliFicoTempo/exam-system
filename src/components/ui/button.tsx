import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger"; children: ReactNode };
export function Button({ variant = "primary", className = "", ...props }: Props) {
  const variantClass = variant === "secondary" ? "btn-secondary" : variant === "danger" ? "btn-danger" : "";
  return <button {...props} className={`btn ${variantClass} ${className}`} />;
}

export function ButtonLink({ variant = "primary", className = "", ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: "primary" | "secondary"; }) {
  return <a {...props} className={`btn ${variant === "secondary" ? "btn-secondary" : ""} ${className}`} />;
}
