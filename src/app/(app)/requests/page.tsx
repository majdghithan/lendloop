"use client";

import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useQuery } from "convex/react";
import { Send } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { EmptyState, ListSkeleton, LoanCard, PageHeader } from "@/components/shared";

export default function MyRequestsPage() {
  const loans = useQuery(api.loans.myRequests);
  const t = useT();
  return (
    <>
      <PageHeader title={t("My requests")} description={t("Tools you asked to borrow.")} />
      {loans === undefined ? (
        <ListSkeleton />
      ) : loans.length === 0 ? (
        <EmptyState icon={Send} title={t("No requests yet")}>
          {t("Find something you need under")}{" "}
          <Link href="/tools" className="font-medium text-primary underline-offset-4 hover:underline">
            {t("All tools")}
          </Link>
          .
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {loans.map((loan) => (
            <li key={loan._id}>
              <LoanCard loan={loan} who={t("From {name}", { name: loan.lenderName })} person={{ name: loan.lenderName, imageUrl: loan.lenderImage }} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
