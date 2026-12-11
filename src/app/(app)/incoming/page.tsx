"use client";

import { useMutation, useQuery } from "convex/react";
import { Check, Inbox, Undo2, X } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { EmptyState, ListSkeleton, LoanCard, PageHeader, useRun } from "@/components/shared";
import { Button } from "@/components/ui/button";

export default function IncomingPage() {
  const loans = useQuery(api.loans.incoming);
  const decide = useMutation(api.loans.decide);
  const markReturned = useMutation(api.loans.markReturned);
  const { run, busy } = useRun();

  return (
    <>
      <PageHeader title="Incoming requests" description="Requests for tools you lend out." />
      {loans === undefined ? (
        <ListSkeleton />
      ) : loans.length === 0 ? (
        <EmptyState icon={Inbox} title="No requests yet">
          When a neighbour asks to borrow one of your tools, it shows up here.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {loans.map((loan) => (
            <li key={loan._id}>
              <LoanCard loan={loan} who={`Requested by ${loan.borrowerName}`} person={{ name: loan.borrowerName, imageUrl: loan.borrowerImage }}>
                {loan.status === "pending" && (
                  <>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => run(() => decide({ loanId: loan._id, decision: "approved" }), `Approved. ${loan.borrowerName} can pick it up.`)}
                    >
                      <Check /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => run(() => decide({ loanId: loan._id, decision: "declined" }), "Request declined")}
                    >
                      <X /> Decline
                    </Button>
                  </>
                )}
                {loan.status === "approved" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => run(() => markReturned({ loanId: loan._id }), `${loan.toolName} is back and available again`)}
                  >
                    <Undo2 /> Mark returned
                  </Button>
                )}
              </LoanCard>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
