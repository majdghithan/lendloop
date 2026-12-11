"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { Authenticated, AuthLoading, Unauthenticated, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Loading } from "@/components/ui";

const links = [
  { href: "/tools", label: "All tools" },
  { href: "/listings", label: "My listings" },
  { href: "/requests", label: "My requests" },
  { href: "/incoming", label: "Incoming requests" },
];

function Nav() {
  const pathname = usePathname();
  const me = useQuery(api.users.me);
  const items = me?.isAdmin ? [...links, { href: "/admin", label: "Admin" }] : links;
  return (
    <nav className="flex flex-wrap gap-1">
      {items.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`rounded-md px-3 py-1.5 text-sm ${
            pathname.startsWith(link.href) ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-200"
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-6 py-6">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="text-lg font-semibold text-emerald-700">
          LendLoop
        </Link>
        <UserButton />
      </header>
      <AuthLoading>
        <Loading />
      </AuthLoading>
      <Unauthenticated>
        <p className="text-sm text-stone-600">
          Your session could not be verified with the backend. Try signing out and in again.
        </p>
      </Unauthenticated>
      <Authenticated>
        <div className="mb-8">
          <Nav />
        </div>
        {children}
      </Authenticated>
    </div>
  );
}
