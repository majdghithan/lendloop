"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Download } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { Authenticated, AuthLoading, Unauthenticated, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { ListSkeleton } from "@/components/shared";
import { InstallApp } from "@/components/InstallApp";
import { Footer } from "@/components/Footer";
import { LanguageToggle } from "@/components/LanguageToggle";
import { Logo } from "@/components/Logo";
import { NotificationsBell } from "@/components/NotificationsBell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/tools", label: "All tools" },
  { href: "/listings", label: "My listings" },
  { href: "/requests", label: "My requests" },
  { href: "/incoming", label: "Incoming" },
];

function Nav() {
  const pathname = usePathname();
  const t = useT();
  const me = useQuery(api.users.me);
  const items = me?.isAdmin ? [...links, { href: "/admin", label: "Admin" }] : links;
  return (
    <nav className="-mb-px flex gap-6 overflow-x-auto">
      {items.map((link) => {
        const active = pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "whitespace-nowrap border-b-2 py-3 text-sm font-medium transition-colors",
              active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t(link.label)}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const t = useT();
  const [installOpen, setInstallOpen] = useState(false);
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Logo />
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={() => setInstallOpen(true)}>
              <Download /> {t("Get the app")}
            </Button>
            <Authenticated>
              <NotificationsBell />
            </Authenticated>
            <LanguageToggle />
            <span className="ms-1.5 flex">
              <UserButton />
            </span>
          </div>
        </div>
        <Authenticated>
          <div className="mx-auto max-w-5xl px-6">
            <Nav />
          </div>
        </Authenticated>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">
        <AuthLoading>
          <ListSkeleton grid rows={4} />
        </AuthLoading>
        <Unauthenticated>
          <p className="text-sm text-muted-foreground">
            {t("Your session could not be verified with the backend. Try signing out and in again.")}
          </p>
        </Unauthenticated>
        <Authenticated>{children}</Authenticated>
      </main>
      <Footer />
      <InstallApp open={installOpen} onOpenChange={setInstallOpen} />
    </div>
  );
}
