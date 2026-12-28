import type { ButtonHTMLAttributes } from "react";

/** Bouton : une étiquette en relief */
export const buttonClass = "etiquette text-lg transition hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:hover:translate-y-0";

export default function Button({ className = "", type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={`${buttonClass} ${className}`} {...props} />;
}
