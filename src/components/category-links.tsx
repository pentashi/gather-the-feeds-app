import { Coffee, Sandwich, Utensils, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { Category } from "@/lib/receipt-model";

const items = [
  { id: "matcha", name: "Matcha", icon: Coffee },
  { id: "burgers", name: "Burgers", icon: Sandwich },
  { id: "brunch", name: "Brunch", icon: Utensils },
] as const;

export function CategoryLinks({ selected, compact = false }: { selected?: Category; compact?: boolean }) {
  return <nav aria-label="Explore categories" className={compact ? "category-nav compact" : "category-nav"}>
    {items.map(({ id, name, icon: Icon }) => <Link key={id} href={`/results?category=${id}`} prefetch={false} aria-current={selected === id ? "page" : undefined}>
      <Icon size={compact ? 15 : 20} aria-hidden />
      <span>{name}</span>
      {!compact && <ArrowUpRight size={14} aria-hidden />}
    </Link>)}
  </nav>;
}
