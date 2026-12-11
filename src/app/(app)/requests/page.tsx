"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Empty, Loading, LoanRow, PageTitle } from "@/components/ui";

export default function MyRequestsPage() {
  const loans = useQuery(api.loans.myRequests);
  return (
    <>
      <PageTitle hint="Tools you asked to borrow.">My requests</PageTitle>
      {loans === undefined ? (
        <Loading />
      ) : loans.length === 0 ? (
        <Empty>No requests yet. Find something under All tools.</Empty>
      ) : (
        <ul className="space-y-3">
          {loans.map((loan) => (
            <LoanRow key={loan._id} loan={loan} who={`From ${loan.lenderName}`} />
          ))}
        </ul>
      )}
    </>
  );
}
