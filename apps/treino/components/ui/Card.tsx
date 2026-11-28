import type { ComponentPropsWithoutRef, ElementType } from "react";
import { cn } from "@/lib/cn";

type CardProps<T extends ElementType> = {
  as?: T;
  /** padding menor (p-3) em vez de p-4 */
  compacto?: boolean;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

export function Card<T extends ElementType = "div">({ as, compacto, className, ...resto }: CardProps<T>) {
  const Tag: ElementType = as ?? "div";
  return <Tag className={cn("rounded-xl border vidro shadow-sm", compacto ? "p-3" : "p-4", className)} {...resto} />;
}
