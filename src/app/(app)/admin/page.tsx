"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Badge, Empty, ErrorText, Loading, LoanRow, PageTitle, useRun } from "@/components/ui";

export default function AdminPage() {
  const me = useQuery(api.users.me);
  if (me === undefined) return <Loading />;
  // The UI check is cosmetic; the queries below throw for non-admins anyway.
  if (!me?.isAdmin) return <Empty>This page is for admins.</Empty>;
  return <AdminView />;
}

function AdminView() {
  const lenders = useQuery(api.users.lenders);
  const loans = useQuery(api.loans.all);
  const setTrusted = useMutation(api.users.setTrusted);
  const { run, busy, error } = useRun();

  return (
    <>
      <PageTitle hint="Remove listings from All tools. Mark lenders you trust.">Admin</PageTitle>
      <ErrorText error={error} />
      <h2 className="mb-3 font-medium">Lenders</h2>
      {lenders === undefined ? (
        <Loading />
      ) : lenders.length === 0 ? (
        <Empty>No lenders yet.</Empty>
      ) : (
        <ul className="mb-10 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {lenders.map((lender) => (
            <li key={lender._id} className="flex items-center justify-between gap-4 px-4 py-3">
              <span className="flex items-center gap-2">
                {lender.name}
                <span className="text-xs text-stone-500">{lender.toolCount} listed</span>
                {lender.trustedLender && <Badge tone="blue">Trusted Lender</Badge>}
              </span>
              <button
                className="btn-ghost"
                disabled={busy}
                onClick={() => run(() => setTrusted({ userId: lender._id, trusted: !lender.trustedLender }))}
              >
                {lender.trustedLender ? "Remove trusted" : "Mark trusted"}
              </button>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mb-3 font-medium">All loans</h2>
      {loans === undefined ? (
        <Loading />
      ) : loans.length === 0 ? (
        <Empty>No loans yet.</Empty>
      ) : (
        <ul className="space-y-3">
          {loans.map((loan) => (
            <LoanRow key={loan._id} loan={loan} who={`${loan.borrowerName} from ${loan.lenderName}`} />
          ))}
        </ul>
      )}
    </>
  );
}
