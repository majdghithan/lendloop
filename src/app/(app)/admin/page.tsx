"use client";

import { useMutation, useQuery } from "convex/react";
import { BadgeCheck, Handshake, ShieldAlert, Users } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { EmptyState, ListSkeleton, LoanCard, PageHeader, useRun } from "@/components/shared";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminPage() {
  const me = useQuery(api.users.me);
  if (me === undefined) return <ListSkeleton />;
  // The UI check is cosmetic; the queries below throw for non-admins anyway.
  if (!me?.isAdmin)
    return (
      <EmptyState icon={ShieldAlert} title="Admins only">
        Ask an admin if you need something removed.
      </EmptyState>
    );
  return <AdminView />;
}

function AdminView() {
  const lenders = useQuery(api.users.lenders);
  const loans = useQuery(api.loans.all);
  const setTrusted = useMutation(api.users.setTrusted);
  const { run, busy } = useRun();

  return (
    <>
      <PageHeader title="Admin" description="Mark lenders you trust and keep an eye on every loan. Remove listings from All tools." />
      <Card className="mb-10">
        <CardHeader>
          <CardTitle>Lenders</CardTitle>
          <CardDescription>Trusted Lenders get a badge on every tool they list.</CardDescription>
        </CardHeader>
        <CardContent>
          {lenders === undefined ? (
            <ListSkeleton rows={2} />
          ) : lenders.length === 0 ? (
            <EmptyState icon={Users} title="No lenders yet">
              People show up here once they list a tool.
            </EmptyState>
          ) : (
            <ul className="divide-y">
              {lenders.map((lender) => (
                <li key={lender._id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={lender.name} imageUrl={lender.imageUrl} className="size-9" />
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-medium">
                        {lender.name}
                        {lender.trustedLender && <BadgeCheck className="size-4 text-sky-600" aria-label="Trusted Lender" />}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {lender.toolCount} {lender.toolCount === 1 ? "tool" : "tools"} listed
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={lender.trustedLender ? "ghost" : "outline"}
                    disabled={busy}
                    onClick={() =>
                      run(
                        () => setTrusted({ userId: lender._id, trusted: !lender.trustedLender }),
                        lender.trustedLender ? `${lender.name} is no longer a Trusted Lender` : `${lender.name} is now a Trusted Lender`,
                      )
                    }
                  >
                    {lender.trustedLender ? "Remove trust" : "Mark trusted"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <h2 className="mb-4 text-lg font-semibold tracking-tight">All loans</h2>
      {loans === undefined ? (
        <ListSkeleton />
      ) : loans.length === 0 ? (
        <EmptyState icon={Handshake} title="No loans yet">
          Every borrow request across LendLoop shows up here.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {loans.map((loan) => (
            <li key={loan._id}>
              <LoanCard loan={loan} who={`${loan.borrowerName} from ${loan.lenderName}`} person={{ name: loan.borrowerName, imageUrl: loan.borrowerImage }} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
