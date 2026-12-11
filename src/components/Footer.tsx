"use client";

import { useT } from "@/lib/i18n";
import Image from "next/image";
import Link from "next/link";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/tools", label: "Browse tools" },
      { href: "/listings", label: "List a tool" },
      { href: "/requests", label: "My requests" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#features", label: "Features" },
      { href: "/#categories", label: "Categories" },
    ],
  },
  {
    title: "Project",
    links: [
      { href: "https://github.com/majdghithan/lendloop", label: "Source code", external: true },
      { href: "https://github.com/majdghithan/lendloop/blob/main/public/images/CREDITS.md", label: "Image credits", external: true },
      { href: "https://www.openstreetmap.org/copyright", label: "Map data © OpenStreetMap", external: true },
    ],
  },
];

export function Footer() {
  const t = useT();
  return (
    <footer className="mt-24 border-t bg-[oklch(0.2_0.03_165)] text-white/70">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold text-white">
            <Image src="/logo.svg" alt="" width={32} height={32} />
            LendLoop
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            {t("A tool library for your street. Borrow what you need, lend what you don't, and keep good tools out of the landfill.")}
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-sm font-semibold text-white">{t(col.title)}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map((link) => (
                <li key={link.label}>
                  {"external" in link ? (
                    <a href={link.href} target="_blank" rel="noreferrer" className="transition-colors hover:text-white">
                      {t(link.label)}
                    </a>
                  ) : (
                    <Link href={link.href} className="transition-colors hover:text-white">
                      {t(link.label)}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>{t("© 2026 LendLoop. Built in Ramallah.")}</p>
          <p>{t("Pickup spots are rounded to about 100 m. We never store your email or address.")}</p>
        </div>
      </div>
    </footer>
  );
}
