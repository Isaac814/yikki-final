import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import {
  ArrowLeft,
  BadgeCheck,
  CreditCard,
  Flag,
  Heart,
  RefreshCw,
  Search,
  Shield,
  Users,
} from "lucide-react";
import { startLogin } from "@/const";
import { toast } from "sonner";

type Section = "overview" | "users" | "reports" | "subscriptions";
const money = (cents: number) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
const date = (value: Date | string | null) =>
  value ? new Date(value).toLocaleDateString() : "—";

export default function Admin() {
  const [section, setSection] = useState<Section>("overview");
  const [search, setSearch] = useState("");
  const utils = trpc.useUtils();
  const me = trpc.auth.me.useQuery(undefined, { retry: false });
  const access = trpc.admin.overview.useQuery(undefined, { retry: false });
  const stats = access.data;
  const userList = trpc.admin.users.useQuery(
    { search: search || undefined },
    { enabled: section === "users", retry: false }
  );
  const reports = trpc.admin.reports.useQuery(
    { status: "open" },
    { enabled: section === "reports" || section === "overview", retry: false }
  );
  const subs = trpc.admin.subscriptions.useQuery(undefined, {
    enabled: section === "subscriptions",
    retry: false,
  });
  const update = trpc.admin.updateReport.useMutation({
    onSuccess: () => {
      void utils.admin.reports.invalidate();
      void utils.admin.overview.invalidate();
    },
  });
  if (access.isLoading || me.isLoading)
    return (
      <main className="grid min-h-screen place-items-center bg-cream text-ink-soft">
        Checking administrator access…
      </main>
    );
  if (access.error) {
    const signedOut = me.data === null;
    const signIn = () => {
      try {
        window.sessionStorage.setItem("yikki.postLoginPath", "/admin");
        startLogin();
      } catch {
        window.sessionStorage.removeItem("yikki.postLoginPath");
        toast.error("Sign-in could not be started. Please try again.");
      }
    };
    return (
      <main className="grid min-h-screen place-items-center bg-cream px-6 text-center">
        <div className="max-w-md">
          <Shield className="mx-auto mb-4 size-9 text-ember" />
          <h1 className="text-2xl font-bold">
            {signedOut ? "Sign in to continue" : "Admin access required"}
          </h1>
          <p className="mt-2 text-ink-soft">
            {signedOut
              ? "Sign in with the account authorized to manage Yikki. You’ll return here after signing in."
              : "This area is restricted to the site administrator."}
          </p>
          {signedOut && (
            <button
              type="button"
              onClick={signIn}
              className="mt-5 min-h-11 rounded-xl bg-ember px-5 py-2.5 font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
              Sign in
            </button>
          )}
          <div>
            <Link
              href="/"
              className="mt-5 inline-block text-ember-deep underline"
            >
              Return to Yikki
            </Link>
          </div>
        </div>
      </main>
    );
  }
  const nav: { id: Section; label: string; icon: typeof Heart }[] = [
    { id: "overview", label: "Overview", icon: Heart },
    { id: "users", label: "Users", icon: Users },
    { id: "reports", label: "Reports", icon: Flag },
    { id: "subscriptions", label: "Premium", icon: CreditCard },
  ];
  const Stat = ({
    label,
    value,
    icon: Icon,
    hint,
  }: {
    label: string;
    value: string | number;
    icon: typeof Heart;
    hint: string;
  }) => (
    <article className="rounded-2xl border border-line bg-paper p-5 shadow-soft">
      <div className="flex items-center justify-between text-ink-soft">
        <span className="text-sm">{label}</span>
        <Icon aria-hidden="true" className="size-5 text-ember-deep" />
      </div>
      <p className="mt-4 text-3xl font-bold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-ink-soft">{hint}</p>
    </article>
  );
  return (
    <div className="grain min-h-screen bg-cream text-ink">
      <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col md:flex-row">
        <aside className="border-b border-line bg-paper/80 p-5 md:w-64 md:border-b-0 md:border-r md:p-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-ink-soft hover:text-ink"
          >
            <ArrowLeft className="size-4" /> Back to Yikki
          </Link>
          <div className="mt-7 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-ember-soft text-ember-deep">
              <Heart className="size-5" />
            </span>
            <div>
              <p className="font-bold">Yikki</p>
              <p className="text-xs text-ink-soft">Admin console</p>
            </div>
          </div>
          <nav
            aria-label="Admin navigation"
            className="mt-7 grid grid-cols-4 gap-2 md:grid-cols-1"
          >
            {nav.map(item => (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                aria-current={section === item.id ? "page" : undefined}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm md:justify-start ${section === item.id ? "bg-ember-soft text-ember-deep" : "text-ink-soft hover:bg-sand hover:text-ink"}`}
              >
                <item.icon aria-hidden="true" className="size-4" />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <p className="mt-8 hidden text-xs leading-relaxed text-ink-soft md:block">
            Operational controls are intentionally limited to read-only account
            and billing views plus report triage.
          </p>
        </aside>
        <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
          <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.2em] text-ember-deep">
                Administration
              </p>
              <h1 className="mt-2 text-3xl font-bold">
                {nav.find(x => x.id === section)?.label}
              </h1>
              <p className="mt-1 text-sm text-ink-soft">
                Live operational data from the application database.
              </p>
            </div>
            <button
              onClick={() => {
                void utils.admin.invalidate();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2 text-sm hover:bg-sand"
            >
              <RefreshCw aria-hidden="true" className="size-4" /> Refresh
            </button>
          </header>
          {section === "overview" && (
            <>
              <section
                aria-label="Application metrics"
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                <Stat
                  label="Registered users"
                  value={stats?.users ?? "—"}
                  icon={Users}
                  hint="Accounts in the user database"
                />
                <Stat
                  label="Open reports"
                  value={stats?.openReports ?? "—"}
                  icon={Flag}
                  hint="Awaiting moderator review"
                />
                <Stat
                  label="Active Premium"
                  value={stats?.activeSubscriptions ?? "—"}
                  icon={BadgeCheck}
                  hint="Subscriptions currently active"
                />
                <Stat
                  label="Successful payments"
                  value={stats?.successfulPayments ?? "—"}
                  icon={CreditCard}
                  hint={
                    stats
                      ? `Recorded gross ${money(stats.grossPaidCents)}`
                      : "Payment records"
                  }
                />
              </section>
              <section className="mt-8 rounded-2xl border border-line bg-paper p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold">Reports needing attention</h2>
                    <p className="mt-1 text-xs text-ink-soft">
                      Reported users remain unchanged; actions only update the
                      review state.
                    </p>
                  </div>
                  <button
                    onClick={() => setSection("reports")}
                    className="text-sm text-ember-deep underline"
                  >
                    Open queue
                  </button>
                </div>
                <ReportRows
                  rows={reports.data ?? []}
                  onReview={(id, status) => update.mutate({ id, status })}
                />
              </section>
            </>
          )}
          {section === "users" && (
            <section className="rounded-2xl border border-line bg-paper p-5">
              <div className="mb-4 flex items-center gap-3">
                <label htmlFor="user-search" className="sr-only">
                  Search users by name, email, or account ID
                </label>
                <div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-cream px-3">
                  <Search aria-hidden="true" className="size-4 text-ink-soft" />
                  <input
                    id="user-search"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search name, email, or account ID"
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                  />
                </div>
                <span className="text-xs text-ink-soft">Read only</span>
              </div>
              {userList.isLoading ? (
                <p className="p-6 text-center text-ink-soft">
                  Loading accounts…
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="text-xs text-ink-soft">
                      <tr>
                        <th className="px-3 py-3">Account</th>
                        <th className="px-3 py-3">Role</th>
                        <th className="px-3 py-3">Joined</th>
                        <th className="px-3 py-3">Last sign-in</th>
                      </tr>
                    </thead>
                    <tbody>
                      {userList.data?.items.map(u => (
                        <tr key={u.id} className="border-t border-line-soft">
                          <td className="px-3 py-3">
                            <span className="block font-medium">
                              {u.name || "Unnamed user"}
                            </span>
                            <span className="text-xs text-ink-soft">
                              {u.email || `Account #${u.id}`}
                            </span>
                          </td>
                          <td className="px-3 py-3 capitalize">{u.role}</td>
                          <td className="px-3 py-3">{date(u.createdAt)}</td>
                          <td className="px-3 py-3">{date(u.lastSignedIn)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {userList.data?.total === 0 && (
                    <p className="p-6 text-center text-ink-soft">
                      No matching accounts.
                    </p>
                  )}
                </div>
              )}
            </section>
          )}
          {section === "reports" && (
            <section className="rounded-2xl border border-line bg-paper p-5">
              <div className="mb-3">
                <h2 className="font-bold">Open moderation queue</h2>
                <p className="mt-1 text-xs text-ink-soft">
                  Review or dismiss submitted reports. No account enforcement is
                  performed here.
                </p>
              </div>
              <ReportRows
                rows={reports.data ?? []}
                onReview={(id, status) => update.mutate({ id, status })}
              />
            </section>
          )}
          {section === "subscriptions" && (
            <section className="rounded-2xl border border-line bg-paper p-5">
              <h2 className="font-bold">Premium subscription records</h2>
              <p className="mt-1 mb-4 text-xs text-ink-soft">
                Read-only Stripe status and renewal information from verified
                webhook state.
              </p>
              {subs.isLoading ? (
                <p className="p-6 text-center text-ink-soft">
                  Loading subscriptions…
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="text-xs text-ink-soft">
                      <tr>
                        <th className="px-3 py-3">Account</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-3 py-3">Period ends</th>
                        <th className="px-3 py-3">Cancel at period end</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subs.data?.map((s, i) => (
                        <tr
                          key={`${s.userId}-${i}`}
                          className="border-t border-line-soft"
                        >
                          <td className="px-3 py-3">
                            {s.name || "Unnamed user"}
                            <span className="block text-xs text-ink-soft">
                              {s.email || `Account #${s.userId}`}
                            </span>
                          </td>
                          <td className="px-3 py-3 capitalize">{s.status}</td>
                          <td className="px-3 py-3">
                            {date(s.currentPeriodEnd)}
                          </td>
                          <td className="px-3 py-3">
                            {s.cancelAtPeriodEnd ? "Yes" : "No"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {subs.data?.length === 0 && (
                    <p className="p-6 text-center text-ink-soft">
                      No subscription records yet.
                    </p>
                  )}
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

function ReportRows({
  rows,
  onReview,
}: {
  rows: {
    id: number;
    targetName: string;
    reason: string;
    status: "open" | "reviewed" | "dismissed";
    createdAt: Date;
    reporterEmail: string | null;
  }[];
  onReview: (id: number, status: "reviewed" | "dismissed") => void;
}) {
  if (!rows.length)
    return (
      <p className="py-7 text-center text-sm text-ink-soft">
        No open reports. New submitted reports will appear here.
      </p>
    );
  return (
    <ul className="mt-4 divide-y divide-line-soft">
      {rows.map(report => (
        <li
          key={report.id}
          className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="font-semibold">{report.reason}</p>
            <p className="mt-1 text-sm text-ink-soft">
              About <span className="text-ink">{report.targetName}</span> ·{" "}
              {report.reporterEmail || "Anonymous reporter"}
            </p>
            <p className="mt-1 text-xs text-ink-soft">
              Submitted {new Date(report.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => onReview(report.id, "reviewed")}
              className="rounded-lg border border-line px-3 py-2 text-xs hover:bg-sand"
            >
              Mark reviewed
            </button>
            <button
              onClick={() => onReview(report.id, "dismissed")}
              className="rounded-lg bg-ember-soft px-3 py-2 text-xs text-ember-deep hover:brightness-110"
            >
              Dismiss
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
