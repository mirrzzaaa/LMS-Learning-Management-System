import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import {
  DollarSign,
  TrendingUp,
  Users,
  CreditCard,
  Wallet,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  X,
  Calendar,
  Infinity, // Tambahkan impor Infinity
} from "lucide-react";
import { supabase } from "/src/utils/supabase-client";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import { Card } from "../../components/ui/Card";
import {
  Table,
  TableRow,
  TableCell,
} from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { formatRupiah } from "/src/utils/formatPrice";
import { motion } from "motion/react";

// --- KONSTANTA ---
const CURRENT_YEAR = new Date().getFullYear();
const PAGE_SIZE = 10;

const MONTH_OPTIONS = [
  { label: "January", value: 0 },
  { label: "February", value: 1 },
  { label: "March", value: 2 },
  { label: "April", value: 3 },
  { label: "May", value: 4 },
  { label: "June", value: 5 },
  { label: "July", value: 6 },
  { label: "Agust", value: 7 },
  { label: "September", value: 8 },
  { label: "October", value: 9 },
  { label: "November", value: 10 },
  { label: "December", value: 11 },
];

// --- KOMPONEN: PAGINATION ---
function Pagination({
  total,
  page,
  pageSize,
  onChange,
}: {
  total: number;
  page: number;
  pageSize: number;
  onChange: (p: number) => void;
}) {
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between pt-4 border-t border-border mt-2">
      <span className="text-[10px] text-muted-foreground tracking-normal">
        {total} data · hal {page} / {totalPages}
      </span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-30 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => onChange(page + 1)}
          disabled={page === totalPages}
          className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-30 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// --- KOMPONEN: MODAL FILTER ---
function FilterModal({
  isOpen,
  onClose,
  currentFilter,
  onApply,
}: {
  isOpen: boolean;
  onClose: () => void;
  currentFilter: { months: number[]; year: number };
  onApply: (filter: { months: number[]; year: number }) => void;
}) {
  const [tempYear, setTempYear] = useState(currentFilter.year);
  const [tempMonths, setTempMonths] = useState<number[]>(
    currentFilter.months,
  );

  useEffect(() => {
    if (isOpen) {
      setTempYear(currentFilter.year);
      setTempMonths(currentFilter.months);
    }
  }, [isOpen, currentFilter]);

  if (!isOpen) return null;

  const toggleMonth = (val: number) => {
    setTempMonths((prev) =>
      prev.includes(val)
        ? prev.filter((m) => m !== val)
        : [...prev, val],
    );
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card border-2 border-border rounded-3xl w-full max-w-md p-8 shadow-2xl"
      >
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2 text-primary">
            <Calendar size={20} />
            <h3 className="text-xl font-semibold tracking-tight">
              Set Filter Periode
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 text-left">
          <div className="space-y-2">
            <label className="text-[10px] text-black tracking-normal">
              Year (type manually)
            </label>
            <input
              type="number"
              value={tempYear}
              onChange={(e) =>
                setTempYear(Number(e.target.value))
              }
              className="w-full bg-background border-2 border-border rounded-xl px-4 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] text-black tracking-normal">
              Select month (can select multiple)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {MONTH_OPTIONS.map((m) => (
                <button
                  key={m.value}
                  onClick={() => toggleMonth(m.value)}
                  className={`px-2 py-2 text-[11px] rounded-lg border transition-all ${tempMonths.includes(m.value) ? "bg-primary/30 text-primary border-primary" : "bg-background text-primary border-primary"}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            onApply({ months: tempMonths, year: tempYear });
            onClose();
          }}
          className="w-full mt-8 py-4 bg-primary text-white rounded-2xl text-sm tracking-normal hover:opacity-90 transition-all"
        >
          Apply Filter
        </button>
      </motion.div>
    </div>
  );
}

// --- FUNGSI HELPER ---
function filterByMultiMonthYear<
  T extends { created_at?: string; start_date?: string },
>(
  items: T[],
  filter: { months: number[]; year: number },
  dateKey: keyof T = "created_at" as keyof T,
): T[] {
  return items.filter((item) => {
    const raw = item[dateKey] as string | undefined;
    if (!raw) return false;
    const date = new Date(raw);
    const yearMatch = date.getFullYear() === filter.year;
    const monthMatch =
      filter.months.length === 0
        ? true
        : filter.months.includes(date.getMonth());
    return yearMatch && monthMatch;
  });
}

// --- UTAMA ---
export default function FinancialOversight() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<
    Transaction[]
  >([]);
  const [memberships, setMemberships] = useState<Membership[]>(
    [],
  );
  const [loading, setLoading] = useState(true);

  const [transFilter, setTransFilter] = useState({
    months: [],
    year: CURRENT_YEAR,
  });
  const [memberFilter, setMemberFilter] = useState({
    months: [],
    year: CURRENT_YEAR,
  });
  const [isTransFilterOpen, setIsTransFilterOpen] =
    useState(false);
  const [isMemberFilterOpen, setIsMemberFilterOpen] =
    useState(false);
  const [transPage, setTransPage] = useState(1);
  const [memberPage, setMemberPage] = useState(1);

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (!sessionId) {
      navigate("/login");
      return;
    }
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      const [transRes, memberRes] = await Promise.all([
        supabase
          .from("transactions")
          .select("*, users(name, email)")
          .order("created_at", { ascending: false }),
        supabase
          .from("memberships")
          .select("*, users(name, email)"),
      ]);
      setTransactions(transRes.data || []);
      setMemberships(memberRes.data || []);
    } catch (err: any) {
      console.error("failed to load data");
    } finally {
      setLoading(false);
    }
  }

  const filteredTrans = useMemo(
    () =>
      filterByMultiMonthYear(
        transactions,
        transFilter,
        "created_at",
      ),
    [transactions, transFilter],
  );
  const filteredMembers = useMemo(
    () =>
      filterByMultiMonthYear(
        memberships,
        memberFilter,
        "start_date",
      ),
    [memberships, memberFilter],
  );
  const pagedTrans = filteredTrans.slice(
    (transPage - 1) * PAGE_SIZE,
    transPage * PAGE_SIZE,
  );
  const pagedMembers = filteredMembers.slice(
    (memberPage - 1) * PAGE_SIZE,
    memberPage * PAGE_SIZE,
  );

  const downloadCSV = (
    filename: string,
    rows: Record<string, any>[],
  ) => {
    if (rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const delimiter = ";";
    const csvContent = [
      headers.join(delimiter),
      ...rows.map((row) =>
        headers
          .map(
            (h) =>
              `"${String(row[h] ?? "").replace(/"/g, '""')}"`,
          )
          .join(delimiter),
      ),
    ].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading)
    return (
      <LoadingSpinner fullScreen text="syncing records..." />
    );

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 text-left">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="Financial Oversight"
          description="monitor revenue and subscription status"
          icon={Wallet}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Revenue"
            value={formatRupiah(
              transactions
                .filter((t) => t.status === "Settlement")
                .reduce((s, t) => s + Number(t.amount || 0), 0),
            )}
            icon={DollarSign}
            color="primary"
          />
          <StatCard
            title="Total Transactions"
            value={transactions.length}
            icon={CreditCard}
            color="secondary"
          />
          <StatCard
            title="Active Subs"
            value={
              memberships.filter(
                (m) =>
                  m.end_date &&
                  (new Date(m.end_date).getFullYear() >= 2099 ||
                    new Date(m.end_date) >= new Date()),
              ).length
            }
            icon={Users}
            color="warning"
          />
          <StatCard
            title="Filtered Total"
            value={formatRupiah(
              filteredTrans
                .filter((t) => t.status === "settlement")
                .reduce((s, t) => s + Number(t.amount || 0), 0),
            )}
            icon={TrendingUp}
            color="primary"
          />
        </div>

        {/* --- TRANSACTIONS --- */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card p-6 rounded-t-2xl border border-border border-b-0">
            <div>
              <h3 className="font-medium text-lg">
                transaction history
              </h3>
              <p className="text-[10px] text-muted-foreground tracking-tight">
                periode:{" "}
                {transFilter.months.length > 0
                  ? transFilter.months
                      .map((m) => MONTH_OPTIONS[m].label)
                      .join(", ")
                  : "All Months"}
                , {transFilter.year}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsTransFilterOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border hover:bg-muted text-xs transition-all"
              >
                <Filter size={14} /> filter
              </button>
              <button
                onClick={() =>
                  downloadCSV(
                    `Trans_${Date.now()}.csv`,
                    filteredTrans.map((t) => ({
                      ID: t.order_id,
                      Name: t.users?.name,
                      Email: t.users?.email,
                      Amount: t.amount,
                      Status: t.status,
                    })),
                  )
                }
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border hover:bg-muted text-xs transition-all"
              >
                <Download size={14} /> export
              </button>
            </div>
          </div>
          <Card className="rounded-t-none border-t-0 mt-0">
            <Table
              headers={[
                "Order ID",
                "User Info",
                "Amount",
                "Status",
                "Date",
              ]}
            >
              {pagedTrans.map((t) => (
                <TableRow key={t.trans_id}>
                  <TableCell>
                    <code className="text-[11px] font-mono">
                      {t.order_id || `TX-${t.trans_id}`}
                    </code>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium">
                        {t.users?.name || "guest"}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {t.users?.email || "-"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-primary">
                      {formatRupiah(t.amount || 0)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        t.status === "settlement"
                          ? "success"
                          : "warning"
                      }
                    >
                      {t.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {new Date(t.created_at).toLocaleDateString(
                      "id-ID",
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </Table>
            <Pagination
              total={filteredTrans.length}
              page={transPage}
              pageSize={PAGE_SIZE}
              onChange={setTransPage}
            />
          </Card>
        </div>

        {/* --- MEMBERSHIP --- */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card p-6 rounded-t-2xl border border-border border-b-0">
            <div>
              <h3 className="font-medium text-lg">
                user subscriptions
              </h3>
              <p className="text-[10px] text-muted-foreground tracking-tight">
                periode:{" "}
                {memberFilter.months.length > 0
                  ? memberFilter.months
                      .map((m) => MONTH_OPTIONS[m].label)
                      .join(", ")
                  : "semua bulan"}
                , {memberFilter.year}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMemberFilterOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border hover:bg-muted text-xs transition-all"
              >
                <Filter size={14} /> filter
              </button>
              <button
                onClick={() =>
                  downloadCSV(
                    `Subs_${Date.now()}.csv`,
                    filteredMembers.map((m) => ({
                      Name: m.users?.name,
                      Email: m.users?.email,
                      Type: m.type,
                      End: m.end_date,
                    })),
                  )
                }
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border hover:bg-muted text-xs transition-all"
              >
                <Download size={14} /> export
              </button>
            </div>
          </div>
          <Card className="rounded-t-none border-t-0 mt-0">
            <Table
              headers={[
                "User Info",
                "Type",
                "Status",
                "Start Date",
                "End Date",
              ]}
            >
              {pagedMembers.map((m) => {
                const isLifetime =
                  new Date(m.end_date).getFullYear() >= 2099;
                const isActive =
                  isLifetime ||
                  new Date(m.end_date) >= new Date();

                return (
                  <TableRow key={m.membership_id}>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium">
                          {m.users?.name || "user"}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {m.users?.email || "-"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge variant="outline">{m.type}</Badge>
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={isActive ? "success" : "error"}
                      >
                        {isLifetime
                          ? "Lifetime"
                          : isActive
                            ? "Active"
                            : "Expired"}
                      </Badge>
                    </TableCell>

                    {/* Tanggal Mulai */}
                    <TableCell className="text-muted-foreground text-xs">
                      {new Date(
                        m.start_date,
                      ).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </TableCell>

                    {/* Tanggal Berakhir */}
                    <TableCell
                      className={`text-xs font-medium ${isLifetime ? "text-amber-600" : "text-muted-foreground"}`}
                    >
                      {isLifetime ? (
                        <span className="flex items-center gap-1">
                          <Infinity size={12} /> lifetime
                        </span>
                      ) : (
                        new Date(m.end_date).toLocaleDateString(
                          "id-ID",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          },
                        )
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </Table>
            <Pagination
              total={filteredMembers.length}
              page={memberPage}
              pageSize={PAGE_SIZE}
              onChange={setMemberPage}
            />
          </Card>
        </div>

        <FilterModal
          isOpen={isTransFilterOpen}
          onClose={() => setIsTransFilterOpen(false)}
          currentFilter={transFilter}
          onApply={(f) => {
            setTransFilter(f);
            setTransPage(1);
          }}
        />
        <FilterModal
          isOpen={isMemberFilterOpen}
          onClose={() => setIsMemberFilterOpen(false)}
          currentFilter={memberFilter}
          onApply={(f) => {
            setMemberFilter(f);
            setMemberPage(1);
          }}
        />
      </div>
    </div>
  );
}

interface Transaction {
  trans_id: number;
  amount: number;
  status: string;
  created_at: string;
  user_id: string;
  order_id: string;
  plan_id: number | null;
  course_id: number | null;
  users: { name: string; email: string };
}
interface Membership {
  membership_id: number;
  type: string;
  status: string;
  start_date: string;
  end_date: string;
  amount: number;
  user_id: string;
  plan_id: number;
  users: { name: string; email: string };
}