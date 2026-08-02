import { useState, useEffect } from "react";
import {
  Users,
  BookOpen,
  TrendingUp,
  BarChart3,
  Wallet,
  Crown,
  Award,
  MessageSquare,
  CheckCircle,
  Clock,
  XCircle,
  GraduationCap,
  FileText,
  RefreshCw,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { supabase } from "/src/utils/supabase-client";
import { useAuth } from "../../contexts/AuthContext";
import { PageHeader } from "../../components/ui/PageHeader";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { motion } from "motion/react";

const formatRp = (val: number) =>
  `Rp ${val.toLocaleString("id-ID")}`;
const formatRpShort = (val: number) => {
  if (val >= 1_000_000)
    return `Rp ${(val / 1_000_000).toFixed(1)}jt`;
  if (val >= 1_000) return `Rp ${(val / 1_000).toFixed(0)}rb`;
  return `Rp ${val}`;
};

const COLORS = {
  primary: "#004d40",
  gold: "#D4AF37",
  green: "#22c55e",
  amber: "#f59e0b",
  red: "#ef4444",
  gray: "#6b7280",
  blue: "#3b82f6",
  purple: "#8b5cf6",
};

const statusColor: Record<string, string> = {
  settlement: COLORS.green,
  pending: COLORS.amber,
  cancel: COLORS.red,
  expire: COLORS.gray,
  failure: COLORS.red,
  capture: COLORS.blue,
};

const statusBadgeCls: Record<string, string> = {
  settlement: "bg-emerald-100 text-emerald-700",
  pending: "bg-amber-100 text-amber-700",
  cancel: "bg-red-100 text-red-700",
  expire: "bg-gray-100 text-gray-600",
  failure: "bg-red-100 text-red-700",
  capture: "bg-blue-100 text-blue-700",
};

function SectionTitle({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <h2 className="text-xs font-bold tracking-[0.15em] text-muted-foreground uppercase mb-4">
      {children}
    </h2>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: any;
  accent: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground">
          {label}
        </span>
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center`}
          style={{ background: accent + "20" }}
        >
          <Icon className="w-4 h-4" style={{ color: accent }} />
        </div>
      </div>
      <div>
        <p className="text-2xl font-semibold tracking-tight leading-none">
          {value}
        </p>
        {sub && (
          <p className="text-[10px] text-muted-foreground mt-1">
            {sub}
          </p>
        )}
      </div>
    </motion.div>
  );
}

const CustomTooltipRp = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-xl p-3 shadow-lg text-xs space-y-1">
      <p className="font-semibold text-foreground mb-2">
        {label}
      </p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: {formatRp(p.value)}
        </p>
      ))}
    </div>
  );
};

export default function PlatformOverview() {
  const { user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [charts, setCharts] = useState<any>({
    growth: [],
    revenue: [],
    membership: [],
    txStatus: [],
    courseRevenue: [],
    revenueType: [],
  });
  const [recentTx, setRecentTx] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (!authLoading && user && sessionId) loadAllData();
    else if (!authLoading && !sessionId) {
      setError("Session expired. Please login again.");
      setLoading(false);
    }
  }, [authLoading, user]);

  async function loadAllData() {
    try {
      setLoading(true);
      setError(null);

      const [
        { count: totalUsers },
        { count: totalCourses },
        { count: totalCerts },
        { count: totalAiSessions },
        { data: allTx },
        { data: allUsers },
        { count: premiumCount },
        { count: freeCount },
        { count: pendingSubs },
        { count: completedCourses },
      ] = await Promise.all([
        supabase
          .from("users")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("courses")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("certificates")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("ai_sessions")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("transactions")
          .select(
            "amount, created_at, status, order_id, course_id, plan_id",
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("users")
          .select("created_at, membership_status"),
        supabase
          .from("users")
          .select("*", { count: "exact", head: true })
          .eq("membership_status", "Premium"),
        supabase
          .from("users")
          .select("*", { count: "exact", head: true })
          .eq("membership_status", "Free"),
        supabase
          .from("submissions")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase
          .from("user_course_progress")
          .select("*", { count: "exact", head: true })
          .eq("is_completed", true),
      ]);

      const settled =
        allTx?.filter((t) => t.status === "settlement") || [];
      const totalRevenue = settled.reduce(
        (s, t) => s + Number(t.amount || 0),
        0,
      );
      const pendingTx =
        allTx?.filter((t) => t.status === "pending").length ||
        0;
      const failedTx =
        allTx?.filter((t) =>
          ["cancel", "expire", "failure"].includes(t.status),
        ).length || 0;

      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      const months6 = Array.from({ length: 6 }, (_, i) => {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - (5 - i));
        return {
          label: monthNames[d.getMonth()],
          month: d.getMonth(),
          year: d.getFullYear(),
        };
      });

      const growthData = months6.map((m) => ({
        month: m.label,
        total:
          allUsers?.filter((u) => {
            const d = new Date(u.created_at);
            return (
              d.getMonth() === m.month &&
              d.getFullYear() === m.year
            );
          }).length || 0,
        premium:
          allUsers?.filter((u) => {
            const d = new Date(u.created_at);
            return (
              d.getMonth() === m.month &&
              d.getFullYear() === m.year &&
              u.membership_status === "Premium"
            );
          }).length || 0,
      }));

      const revenueData = months6.map((m) => ({
        month: m.label,
        settlement: settled
          .filter((t) => {
            const d = new Date(t.created_at);
            return (
              d.getMonth() === m.month &&
              d.getFullYear() === m.year
            );
          })
          .reduce((s, t) => s + Number(t.amount || 0), 0),
        pending:
          allTx
            ?.filter((t) => {
              const d = new Date(t.created_at);
              return (
                t.status === "pending" &&
                d.getMonth() === m.month &&
                d.getFullYear() === m.year
              );
            })
            .reduce((s, t) => s + Number(t.amount || 0), 0) ||
          0,
      }));

      // tx status pie
      const statusMap: Record<string, number> = {};
      allTx?.forEach((t) => {
        statusMap[t.status] = (statusMap[t.status] || 0) + 1;
      });
      const txStatus = Object.entries(statusMap).map(
        ([name, value]) => ({
          name,
          value,
          color: statusColor[name] || COLORS.gray,
        }),
      );

      // revenue type split
      const memRev = settled
        .filter((t) => t.plan_id && !t.course_id)
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const courseRev = settled
        .filter((t) => t.course_id && !t.plan_id)
        .reduce((s, t) => s + Number(t.amount || 0), 0);

      setRecentTx(allTx?.slice(0, 10) || []);
      setStats({
        total_users: totalUsers || 0,
        total_courses: totalCourses || 0,
        total_revenue: totalRevenue,
        settled_tx: settled.length,
        pending_tx: pendingTx,
        failed_tx: failedTx,
        total_certs: totalCerts || 0,
        ai_sessions: totalAiSessions || 0,
        pending_subs: pendingSubs || 0,
        completed_courses: completedCourses || 0,
        mem_rev: memRev,
        course_rev: courseRev,
      });

      setCharts({
        growth: growthData,
        revenue: revenueData,
        membership: [
          {
            name: "Free",
            value: freeCount || 0,
            color: COLORS.gray,
          },
          {
            name: "Premium",
            value: premiumCount || 0,
            color: COLORS.gold,
          },
        ],
        txStatus,
        revenueType: [
          {
            name: "Membership",
            value: memRev,
            color: COLORS.gold,
          },
          {
            name: "Courses",
            value: courseRev,
            color: COLORS.primary,
          },
        ],
      });
    } catch (err: any) {
      setError(err.message || "Failed to connect to database");
    } finally {
      setLoading(false);
    }
  }

  if (loading)
    return (
      <LoadingSpinner
        fullScreen
        text="Syncing Nortis AI Database..."
      />
    );

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8 text-left">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <PageHeader
            title="Platform Overview"
            description="Real-time analytics for Nortis AI Academy"
            icon={BarChart3}
          />
          <button
            onClick={loadAllData}
            className="flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors border border-border rounded-xl px-4 py-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {error && (
          <Alert variant="error" title="Sync Error">
            {error}
          </Alert>
        )}

        {/* ── KPI Strip ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3">
          {[
            {
              label: "Users",
              value: stats?.total_users,
              icon: Users,
              accent: COLORS.primary,
            },
            {
              label: "Courses",
              value: stats?.total_courses,
              icon: BookOpen,
              accent: COLORS.blue,
            },
            {
              label: "Settled",
              value: stats?.settled_tx,
              icon: CheckCircle,
              accent: COLORS.green,
            },

            {
              label: "Completions",
              value: stats?.completed_courses,
              icon: GraduationCap,
              accent: COLORS.purple,
            },
          ].map((k) => (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-muted-foreground">
                  {k.label}
                </span>
                <k.icon
                  className="w-3.5 h-3.5"
                  style={{ color: k.accent }}
                />
              </div>
              <p className="text-xl font-semibold tracking-tight">
                {k.value ?? 0}
              </p>
            </motion.div>
          ))}
        </div>

        {/* ── Revenue Hero + Donut row ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Revenue area chart — wide */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-2 bg-card border border-border rounded-2xl p-6"
          >
            <div className="flex items-start justify-between mb-6">
              <div>
                <p className="text-xs font-semibold text-muted-foreground tracking-widest">
                  Total Revenue
                </p>
                <p className="text-4xl font-semibold tracking-tighter mt-1">
                  {formatRp(stats?.total_revenue || 0)}
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  settlement only · all time
                </p>
              </div>
              <div className="flex gap-6 text-right">
                <div>
                  <p className="text-[10px] text-muted-foreground font-semibold">
                    Membership
                  </p>
                  <p className="text-sm font-semibold text-amber-500">
                    {formatRpShort(stats?.mem_rev || 0)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground font-semibold">
                    Courses
                  </p>
                  <p
                    className="text-sm font-semibold"
                    style={{ color: COLORS.primary }}
                  >
                    {formatRpShort(stats?.course_rev || 0)}
                  </p>
                </div>
              </div>
            </div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.revenue}>
                  <defs>
                    <linearGradient
                      id="gSettle"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor={COLORS.green}
                        stopOpacity={0.2}
                      />
                      <stop
                        offset="95%"
                        stopColor={COLORS.green}
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient
                      id="gPend"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor={COLORS.amber}
                        stopOpacity={0.15}
                      />
                      <stop
                        offset="95%"
                        stopColor={COLORS.amber}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e5e7eb"
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10 }}
                    tickFormatter={formatRpShort}
                    width={60}
                  />
                  <Tooltip content={<CustomTooltipRp />} />
                  <Legend
                    wrapperStyle={{ fontSize: 11 }}
                    formatter={(v) =>
                      v === "settlement"
                        ? "Settlement"
                        : "Pending"
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="settlement"
                    name="settlement"
                    stroke={COLORS.green}
                    strokeWidth={2.5}
                    fill="url(#gSettle)"
                    dot={{ r: 3 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="pending"
                    name="pending"
                    stroke={COLORS.amber}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    fill="url(#gPend)"
                    dot={{ r: 3 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Revenue type donut */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-border rounded-2xl p-6 flex flex-col"
          >
            <p className="text-xs font-semibold text-muted-foreground tracking-widest mb-4">
              Revenue Breakdown
            </p>
            <div className="flex-1 flex items-center justify-center">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={charts.revenueType}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {charts.revenueType.map(
                      (e: any, i: number) => (
                        <Cell key={i} fill={e.color} />
                      ),
                    )}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => formatRp(v)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-2">
              {charts.revenueType.map((e: any) => (
                <div
                  key={e.name}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ background: e.color }}
                    />
                    <span className="font-medium">
                      {e.name}
                    </span>
                  </span>
                  <span className="font-semibold">
                    {formatRpShort(e.value)}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── User growth + membership + tx status ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* User growth — 2 cols */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-2 bg-card border border-border rounded-2xl p-6"
          >
            <p className="text-xs font-semibold text-muted-foreground tracking-widest mb-4">
              User Growth - 6 Months
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.growth}
                  margin={{
                    top: 10,
                    right: 10,
                    left: -15, // Disesuaikan agar angka Y Axis tidak terpotong
                    bottom: 0,
                  }}
                  /* PENGATURAN GAP: 
          barGap: jarak antar bar dalam satu kategori (Bulan)
          barCategoryGap: jarak antar kategori bulan
        */
                  barGap={8}
                  barCategoryGap="20%"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e5e7eb"
                    opacity={0.4}
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    allowDecimals={false}
                    dx={-5}
                  />
                  <Tooltip
                    cursor={{ fill: "#f1f5f9", opacity: 0.5 }}
                    contentStyle={{
                      borderRadius: 12,
                      border: "none",
                      boxShadow:
                        "0 10px 15px -3px rgba(0,0,0,0.1)",
                      fontSize: 12,
                      padding: "12px",
                    }}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{
                      fontSize: 11,
                      paddingBottom: "20px",
                      textTransform: "lowercase", // Biar gaya konsisten dengan dashboard-mu
                    }}
                  />

                  {/* All Users: Hijau Nortis (Primary) */}
                  <Bar
                    dataKey="total"
                    name="all users"
                    fill="#004d40"
                    radius={[4, 4, 0, 0]}
                    // Hapus maxBarSize agar Recharts mengatur lebar yang ideal otomatis
                  />

                  {/* Premium: Gold (Secondary) */}
                  <Bar
                    dataKey="premium"
                    name="premium"
                    fill="#D4AF37"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Membership donut */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-border rounded-2xl p-6 flex flex-col"
          >
            <p className="text-xs font-semibold text-muted-foreground tracking-widest mb-4">
              Membership Split
            </p>
            <div className="flex-1 flex items-center justify-center">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={charts.membership}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {charts.membership.map(
                      (e: any, i: number) => (
                        <Cell key={i} fill={e.color} />
                      ),
                    )}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-2">
              {charts.membership.map((e: any) => (
                <div
                  key={e.name}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ background: e.color }}
                    />
                    <span className="font-medium">
                      {e.name}
                    </span>
                  </span>
                  <span className="font-semibold">
                    {e.value} users
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── Transaction status pie + recent table ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tx status */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-border rounded-2xl p-6 flex flex-col"
          >
            <p className="text-xs font-semibold text-muted-foreground tracking-widest mb-4">
              Transaction Status
            </p>
            <div className="flex-1 flex items-center justify-center">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={charts.txStatus}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    paddingAngle={3}
                  >
                    {charts.txStatus.map(
                      (e: any, i: number) => (
                        <Cell key={i} fill={e.color} />
                      ),
                    )}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-2">
              {charts.txStatus.map((e: any) => (
                <div
                  key={e.name}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ background: e.color }}
                    />
                    <span className="font-medium capitalize">
                      {e.name}
                    </span>
                  </span>
                  <span className="font-semibold">
                    {e.value}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Recent transactions */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-2 bg-card border border-border rounded-2xl p-6"
          >
            <p className="text-xs font-semibold text-muted-foreground tracking-widest mb-4">
              Recent Transactions
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border">
                    {[
                      "Order ID",
                      "Type",
                      "Amount",
                      "Status",
                      "Date",
                    ].map((h) => (
                      <th
                        key={h}
                        className="text-left py-2 px-3 font-semibold text-muted-foreground"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recentTx.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="text-center py-8 text-muted-foreground"
                      >
                        No transactions
                      </td>
                    </tr>
                  ) : (
                    recentTx.map((t, i) => (
                      <tr
                        key={i}
                        className="border-b border-border/40 hover:bg-muted/20 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-mono text-[10px] text-muted-foreground truncate max-w-[120px]">
                          {t.order_id?.slice(-12) || "—"}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${t.plan_id ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}
                          >
                            {t.plan_id
                              ? "Membership"
                              : "Course"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-semibold">
                          {formatRpShort(Number(t.amount || 0))}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${statusBadgeCls[t.status] || "bg-gray-100 text-gray-600"}`}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground">
                          {new Date(
                            t.created_at,
                          ).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}