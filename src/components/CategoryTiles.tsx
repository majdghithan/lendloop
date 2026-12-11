"use client";

import { useT } from "@/lib/i18n";
import { ChevronRight } from "lucide-react";
import { CATEGORIES, type Category } from "../../convex/model";
import { cn } from "@/lib/utils";

// One colour per category; the photo fades into it from the left.
const tone: Record<Category, string> = {
  power_tools: "from-orange-600 via-orange-600/90",
  hand_tools: "from-sky-700 via-sky-700/90",
  garden: "from-emerald-700 via-emerald-700/90",
  kitchen: "from-rose-600 via-rose-600/90",
  camping: "from-teal-700 via-teal-700/90",
  cleaning: "from-indigo-600 via-indigo-600/90",
  sports: "from-lime-700 via-lime-700/90",
  other: "from-stone-700 via-stone-700/90",
};

export const categoryImage = (category: Category) => `/images/tools/${category}.jpg`;

export function CategoryTiles({
  counts,
  selected,
  onSelect,
}: {
  counts: Partial<Record<Category, number>>;
  selected: Category | "";
  onSelect: (category: Category | "") => void;
}) {
  const t = useT();
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {(Object.keys(CATEGORIES) as Category[]).map((category) => {
        const active = selected === category;
        const count = counts[category] ?? 0;
        return (
          <button
            key={category}
            type="button"
            onClick={() => onSelect(active ? "" : category)}
            aria-pressed={active}
            className={cn(
              "group relative h-28 overflow-hidden rounded-2xl text-start text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              active && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
              selected && !active && "opacity-60 hover:opacity-100",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative, already sized */}
            <img
              src={categoryImage(category)}
              alt=""
              className="absolute inset-y-0 end-0 h-full w-3/5 object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <span className={cn("absolute inset-0 bg-gradient-to-r to-transparent rtl:bg-gradient-to-l", tone[category])} />
            <span className="relative flex h-full flex-col justify-between p-4">
              <span>
                <span className="block text-base font-semibold leading-tight drop-shadow-sm">{t(CATEGORIES[category])}</span>
                <span className="mt-0.5 block text-xs text-white/80">
                  {t.locale === "ar" ? t("{n} tools", { n: count }) : `${count} ${count === 1 ? "tool" : "tools"}`}
                </span>
              </span>
              <span className="inline-flex w-fit items-center gap-0.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm">
                {t(active ? "Showing" : "Browse")} <ChevronRight className="size-3.5 rtl:rotate-180" />
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
