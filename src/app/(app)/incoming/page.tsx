"use client";

import { useT } from "@/lib/i18n";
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
  const t = useT();

  return (
    <>
      <PageHeader title={t("Incoming requests")} description={t("Requests for tools you lend out.")} />
      {loans === undefined ? (
        <ListSkeleton />
      ) : loans.length === 0 ? (
        <EmptyState icon={Inbox} title={t("No requests yet")}>
          {t("When a neighbour asks to borrow one of your tools, it shows up here.")}
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {loans.map((loan) => (
            <li key={loan._id}>
              <LoanCard loan={loan} who={t("Requested by {name}", { name: loan.borrowerName })} person={{ name: loan.borrowerName, imageUrl: loan.borrowerImage }}>
                {loan.status === "pending" && (
                  <>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => run(() => decide({ loanId: loan._id, decision: "approved" }), t("Approved. {name} can pick it up.", { name: loan.borrowerName }))}
                    >
                      <Check /> {t("Approve")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => run(() => decide({ loanId: loan._id, decision: "declined" }), t("Request declined"))}
                    >
                      <X /> {t("Decline")}
                    </Button>
                  </>
                )}
                {loan.status === "approved" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => run(() => markReturned({ loanId: loan._id }), t("{name} is back and available again", { name: loan.toolName }))}
                  >
                    <Undo2 /> {t("Mark returned")}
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
