"use client";

import { useT } from "@/lib/i18n";
import Link from "next/link";
import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarRange,
  CircleCheck,
  HandHeart,
  Lock,
  MapPin,
  PackagePlus,
  Repeat,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { api } from "../../convex/_generated/api";
import { CATEGORIES, type Category } from "../../convex/model";
import { categoryImage } from "@/components/CategoryTiles";
import { Footer } from "@/components/Footer";
import { LanguageToggle } from "@/components/LanguageToggle";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const neighbours = ["lina", "omar", "sara", "karim", "maya"];

const steps = [
  { icon: PackagePlus, title: "List what you own", text: "Add a tool in a few seconds: a name, a category and where to pick it up." },
  { icon: CalendarRange, title: "Request the days you need", text: "Pick dates on a calendar. The owner approves or declines in one tap." },
  { icon: Repeat, title: "Pick up, use, return", text: "The owner marks it returned. Running late? A polite reminder goes out for them." },
];

const features = [
  { icon: MapPin, title: "Tools on a map", text: "See what's lendable around you and sort by distance." },
  { icon: Bell, title: "Notifications", text: "Requests, approvals and returns land in your bell instantly." },
  { icon: BadgeCheck, title: "Trusted Lenders", text: "A badge for neighbours with a good track record." },
  { icon: Lock, title: "Private by default", text: "First names only. Pickup spots are rounded to about 100 m." },
  { icon: ShieldCheck, title: "Overdue reminders", text: "Automatic, friendly nudges so nobody has to chase." },
  { icon: Smartphone, title: "Install as an app", text: "Add LendLoop to your home screen like a native app." },
];

function StartButton({ size = "lg", children }: { size?: "sm" | "lg"; children?: React.ReactNode }) {
  const t = useT();
  const className = size === "lg" ? "h-12 px-6 text-base" : undefined;
  return (
    <>
      <Show when="signed-out">
        <SignUpButton mode="modal">
          <Button size={size} className={className}>
            {children ?? t("Start now")} <ArrowRight className="rtl:rotate-180" />
          </Button>
        </SignUpButton>
      </Show>
      <Show when="signed-in">
        <Button size={size} className={className} asChild>
          <Link href="/tools">
            {t("Open LendLoop")} <ArrowRight className="rtl:rotate-180" />
          </Link>
        </Button>
      </Show>
    </>
  );
}

export default function Home() {
  const tools = useQuery(api.tools.publicList);
  const t = useT();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#how-it-works" className="hover:text-foreground">{t("How it works")}</a>
            <a href="#categories" className="hover:text-foreground">{t("Categories")}</a>
            <a href="#features" className="hover:text-foreground">{t("Features")}</a>
          </nav>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <Show when="signed-out">
              <SignInButton mode="modal">
                <Button variant="ghost">{t("Sign in")}</Button>
              </SignInButton>
            </Show>
            <StartButton size="sm" />
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_80%_-10%,oklch(0.9_0.06_162/.55),transparent)]" />
          <div className="mx-auto grid max-w-6xl items-center gap-16 px-6 py-16 sm:py-24 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-primary shadow-xs">
                <HandHeart className="size-3.5" /> {t("A tool library for your street")}
              </span>
              <h1 className="mt-5 text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
                {t("Borrow what you need.")} <span className="text-primary">{t("Lend what you don't.")}</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg text-muted-foreground">
                {t("Most tools spend the year sitting in a shed. Share yours with the people next door, and borrow the tent you only need once a year.")}
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <StartButton>{t("Start now, it's free")}</StartButton>
                <Button size="lg" variant="outline" className="h-12 px-6 text-base" asChild>
                  <a href="#how-it-works">{t("See how it works")}</a>
                </Button>
              </div>
              <div className="mt-10 flex items-center gap-3">
                <div className="flex -space-x-2.5 rtl:space-x-reverse">
                  {neighbours.map((n) => (
                    // eslint-disable-next-line @next/next/no-img-element -- local, already sized
                    <img key={n} src={`/images/avatars/${n}.jpg`} alt="" className="size-9 rounded-full object-cover ring-2 ring-background" />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">{tools ? (t.locale === "ar" ? t("{n} tools", { n: tools.length }) : `${tools.length} tools`) : "..."}</span> {t("ready to borrow right now")}
                </p>
              </div>
            </div>

            {/* Product visual: a tool card with a notification and a distance chip around it */}
            <div className="relative mx-auto w-full max-w-sm lg:me-4" aria-hidden>
              <div className="absolute -inset-5 -z-10 rotate-3 rounded-[2rem] bg-gradient-to-br from-emerald-600 to-emerald-900" />
              <div className="overflow-hidden rounded-2xl border bg-card shadow-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element -- local, already sized */}
                <img src="/images/tools/power_tools.jpg" alt="" className="aspect-[16/10] w-full object-cover" />
                <div className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{t("Cordless drill")}</p>
                      <p className="text-xs text-muted-foreground">{t("Power tools")} · {t("Like new")}</p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20">{t("Available")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local, already sized */}
                    <img src="/images/avatars/lina.jpg" alt="" className="size-7 rounded-full object-cover" />
                    <span className="text-sm">{t.locale === "ar" ? "لينا" : "Lina"}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700">
                      <BadgeCheck className="size-4" /> {t("Trusted")}
                    </span>
                  </div>
                  <div className="rounded-lg bg-primary py-2 text-center text-sm font-medium text-primary-foreground">{t("Request to borrow")}</div>
                </div>
              </div>
              <div className="absolute -top-6 -start-10 hidden w-64 items-start gap-3 rounded-xl border bg-card p-3 shadow-xl sm:flex">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                  <CircleCheck className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-medium">{t("Lina approved your request")}</span>
                  <span className="block text-xs text-muted-foreground">{t("Pick it up on Saturday")}</span>
                </span>
              </div>
              <div className="absolute -end-8 bottom-28 hidden items-center gap-2 rounded-full border bg-card px-3 py-2 text-sm font-medium shadow-xl sm:flex">
                <MapPin className="size-4 text-primary" /> {t("{d} m away", { d: 350 })}
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 border-y bg-card/60">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <SectionTitle eyebrow={t("How it works")} title={t("Three steps, no deposits, no awkward texts")} />
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="relative rounded-2xl border bg-background p-6">
                  <span className="absolute top-5 end-6 text-5xl font-semibold text-muted-foreground/15">{i + 1}</span>
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                    <Icon className="size-5" />
                  </span>
                  <p className="mt-5 font-semibold">{t(title)}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{t(text)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Categories */}
        <section id="categories" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
          <SectionTitle eyebrow={t("Categories")} title={t("From drills to tents")} />
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {(Object.keys(CATEGORIES) as Category[]).map((c) => {
              const count = tools?.filter((t) => t.category === c).length ?? 0;
              return (
                <Link key={c} href="/tools" className="group relative aspect-[4/3] overflow-hidden rounded-2xl shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local, already sized */}
                  <img src={categoryImage(c)} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <span className="absolute inset-x-4 bottom-4 text-white">
                    <span className="block font-semibold">{t(CATEGORIES[c])}</span>
                    <span className="text-xs text-white/80">{count ? (t.locale === "ar" ? t("{n} available", { n: count }) : `${count} available`) : t("Be the first to lend")}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 border-y bg-card/60">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <SectionTitle eyebrow={t("Features")} title={t("Everything a street-sized library needs")} />
            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, text }) => (
                <div key={title} className="bg-background p-7">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="size-5" />
                  </span>
                  <p className="mt-4 font-semibold">{t(title)}</p>
                  <p className="mt-1.5 text-sm text-muted-foreground">{t(text)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Available now */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="flex items-end justify-between gap-4">
            <SectionTitle eyebrow={t("Live")} title={t("Available right now")} align="left" />
            <Link href="/tools" className="hidden items-center gap-1 text-sm font-medium text-primary hover:underline sm:inline-flex">
              {t("Browse all")} <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
          </div>
          {tools === undefined ? (
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          ) : tools.length === 0 ? (
            <p className="mt-10 text-sm text-muted-foreground">{t("Nothing listed yet. Be the first to lend something.")}</p>
          ) : (
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {tools.slice(0, 8).map((tool, i) => (
                <li key={i} className="flex items-center gap-3 rounded-xl border bg-card p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local, already sized */}
                  <img src={categoryImage(tool.category)} alt="" className="size-14 rounded-lg object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{tool.name}</span>
                    <span className="text-xs text-muted-foreground">{t(CATEGORIES[tool.category])}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 to-emerald-950 px-8 py-14 text-center text-white sm:px-16">
            <div className="pointer-events-none absolute -top-24 -end-24 size-72 rounded-full bg-white/10 blur-2xl" />
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t("Your neighbours already own it.")}</h2>
            <p className="mx-auto mt-4 max-w-md text-white/75">{t("Join in a minute, list one thing you rarely use, and borrow the next thing you need.")}</p>
            <div className="mt-8 flex justify-center [&_a]:bg-white [&_a]:text-emerald-900 [&_button]:bg-white [&_button]:text-emerald-900 [&_button:hover]:bg-white/90">
              <StartButton />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function SectionTitle({ eyebrow, title, align = "center" }: { eyebrow: string; title: string; align?: "center" | "left" }) {
  return (
    <div className={align === "center" ? "text-center" : undefined}>
      <p className="text-sm font-semibold text-primary">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h2>
    </div>
  );
}
