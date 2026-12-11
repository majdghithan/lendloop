"use client";

import Link from "next/link";
import { Show, SignInButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { CATEGORIES } from "../../convex/model";

export default function Home() {
  const tools = useQuery(api.tools.publicList);

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">LendLoop</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Borrow what you need. Lend what you don&apos;t.</h1>
      <p className="mt-4 max-w-xl text-stone-600">
        A tool library for your street. List the drill that sits in your shed, borrow the tent you need once a year.
      </p>
      <div className="mt-8">
        <Show when="signed-out">
          <SignInButton mode="modal">
            <button className="btn-primary px-5 py-2.5 text-base">Sign in to lend or borrow</button>
          </SignInButton>
        </Show>
        <Show when="signed-in">
          <Link href="/tools" className="btn-primary px-5 py-2.5 text-base">
            Open LendLoop
          </Link>
        </Show>
      </div>

      <section className="mt-16">
        <h2 className="text-lg font-semibold">Available now</h2>
        {tools === undefined ? (
          <p className="mt-4 text-sm text-stone-500">Loading tools...</p>
        ) : tools.length === 0 ? (
          <p className="mt-4 text-sm text-stone-500">Nothing listed yet. Be the first to lend something.</p>
        ) : (
          <ul className="mt-4 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
            {tools.map((tool, i) => (
              <li key={i} className="flex items-center justify-between px-4 py-3">
                <span>{tool.name}</span>
                <span className="text-sm text-stone-500">{CATEGORIES[tool.category]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
