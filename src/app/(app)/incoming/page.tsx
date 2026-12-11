"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Empty, ErrorText, Loading, LoanRow, PageTitle, useRun } from "@/components/ui";

export default function IncomingPage() {
  const loans = useQuery(api.loans.incoming);
  const decide = useMutation(api.loans.decide);
  const markReturned = useMutation(api.loans.markReturned);
  const { run, busy, error } = useRun();

  return (
    <>
      <PageTitle hint="Requests for tools you lend out.">Incoming requests</PageTitle>
      <ErrorText error={error} />
      {loans === undefined ? (
        <Loading />
      ) : loans.length === 0 ? (
        <Empty>Nobody has asked to borrow your tools yet.</Empty>
      ) : (
        <ul className="space-y-3">
          {loans.map((loan) => (
            <LoanRow key={loan._id} loan={loan} who={`Requested by ${loan.borrowerName}`}>
              {loan.status === "pending" && (
                <>
                  <button className="btn-primary" disabled={busy} onClick={() => run(() => decide({ loanId: loan._id, decision: "approved" }))}>
                    Approve
                  </button>
                  <button className="btn-ghost" disabled={busy} onClick={() => run(() => decide({ loanId: loan._id, decision: "declined" }))}>
                    Decline
                  </button>
                </>
              )}
              {loan.status === "approved" && (
                <button className="btn-ghost" disabled={busy} onClick={() => run(() => markReturned({ loanId: loan._id }))}>
                  Mark returned
                </button>
              )}
            </LoanRow>
          ))}
        </ul>
      )}
    </>
  );
}
