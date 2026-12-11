"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { Send } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { EmptyState, ListSkeleton, LoanCard, PageHeader } from "@/components/shared";

export default function MyRequestsPage() {
  const loans = useQuery(api.loans.myRequests);
  return (
    <>
      <PageHeader title="My requests" description="Tools you asked to borrow." />
      {loans === undefined ? (
        <ListSkeleton />
      ) : loans.length === 0 ? (
        <EmptyState icon={Send} title="No requests yet">
          Find something you need under{" "}
          <Link href="/tools" className="font-medium text-primary underline-offset-4 hover:underline">
            All tools
          </Link>
          .
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {loans.map((loan) => (
            <li key={loan._id}>
              <LoanCard loan={loan} who={`From ${loan.lenderName}`} person={{ name: loan.lenderName, imageUrl: loan.lenderImage }} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
