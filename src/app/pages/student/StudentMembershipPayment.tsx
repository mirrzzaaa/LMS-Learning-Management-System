import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import {
  ChevronLeft,
  ShieldCheck,
  Lock,
  Zap,
  Crown,
} from "lucide-react";
import { formatRupiah } from "/src/utils/formatPrice";
import { motion, AnimatePresence } from "motion/react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { MidtransPayment } from "../../components/payment/MidtransPayment";
import { PaymentStatusChecker } from "../../components/payment/PaymentStatusChecker";

export default function StudentMembershipPayment() {
  const { planId } = useParams<{ planId: string }>();
  const navigate = useNavigate();

  const [plan, setPlan] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeOrderId, setActiveOrderId] = useState<
    string | null
  >(null);
  const [isPremiumActive, setIsPremiumActive] = useState(false);
  const [membershipEndDate, setMembershipEndDate] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (!planId || isNaN(Number(planId))) {
      navigate("/student/home");
      return;
    }
    fetchData();
  }, [planId]);

  async function fetchData() {
    try {
      setLoading(true);
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!authUser) return navigate("/login");
      setUser(authUser);

      const { data: membership } = await supabase
        .from("memberships")
        .select("end_date")
        .eq("user_id", authUser.id)
        .maybeSingle();

      if (membership?.end_date) {
        const endDate = new Date(membership.end_date);
        const now = new Date();
        const daysLeft = Math.ceil(
          (endDate.getTime() - now.getTime()) /
            (1000 * 60 * 60 * 24),
        );

        if (daysLeft > 7) {
          setIsPremiumActive(true);
          return;
        } else if (daysLeft > 0) {
          setMembershipEndDate(membership.end_date);
        }
      }

      const { data: planData, error } = await supabase
        .from("membership_plans")
        .select("*")
        .eq("plan_id", Number(planId))
        .single();

      if (error || !planData) throw new Error("Plan not found");

      setPlan(planData);
    } catch (err) {
      console.error(
        "❌ Error loading membership payment page:",
        err,
      );
      alert("Failed to load subscription package details.");
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }

  const handlePaymentSuccess = async (orderId: string) => {
    try {
      if (!user || !plan) return;

      setLoading(true);

      let retries = 0;
      let isActivated = false;

      while (retries < 15 && !isActivated) {
        const { data: userData } = await supabase
          .from("users")
          .select("membership_status")
          .eq("user_id", user.id)
          .single();

        if (userData?.membership_status === "Premium") {
          isActivated = true;
          break;
        }

        await new Promise((r) => setTimeout(r, 2000));
        retries++;
      }

      // 🔥 PERBAIKAN: Hapus pembungkus "if (!isActivated)", biarkan kode di bawah ini
      // SELALU berjalan agar plan_id baru (11 atau 12) wajib tertulis ke database!
      const now = new Date();
      const existingEnd = membershipEndDate
        ? new Date(membershipEndDate)
        : now;
      const baseDate = existingEnd > now ? existingEnd : now;
      const startDate = baseDate.toISOString().split("T")[0];

      let endDate: string | null = null;
      if (plan.duration_type !== "lifetime") {
        const expiryDate = new Date(baseDate);
        expiryDate.setMonth(
          expiryDate.getMonth() + (plan.duration_months || 0),
        );
        endDate = expiryDate.toISOString().split("T")[0];
      } else {
        const expiryDate = new Date(baseDate);
        expiryDate.setMonth(expiryDate.getMonth() + 360);
        endDate = expiryDate.toISOString().split("T")[0];
      }

      const calculatedAmount = Math.round(
        plan.price -
          (plan.price * (plan.discount_pct || 0)) / 100,
      );

      // Upsert data paket yang benar-benar dipilih saat ini (plan.plan_id)
      const { error: upsertError } = await supabase
        .from("memberships")
        .upsert(
          {
            user_id: user.id,
            plan_id: plan.plan_id, // Menjamin ID 11 atau 12 tertulis di sini
            type:
              plan.duration_type === "lifetime"
                ? "lifetime"
                : "subscription",
            start_date: startDate,
            end_date: endDate,
            amount: calculatedAmount,
          },
          { onConflict: "user_id" },
        );

      if (upsertError) throw upsertError;

      const { error: userUpdateError } = await supabase
        .from("users")
        .update({ membership_status: "Premium" })
        .eq("user_id", user.id);

      if (userUpdateError) throw userUpdateError;

      navigate(`/student/home`);
    } catch (err: any) {
      console.error("❌ Membership activation error:", err);
      alert(
        "Payment verified. Please refresh your page to see Premium status.",
      );
      navigate(`/student/home`);
    } finally {
      setLoading(false);
    }
  };

  if (loading)
    return (
      <LoadingSpinner
        fullScreen
        text="Preparing your premium access..."
      />
    );

  if (isPremiumActive)
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-card border-2 border-border rounded-[2rem] p-10 text-center space-y-6"
        >
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <Crown className="w-8 h-8 text-primary" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight">
              You're already Premium!
            </h2>
            <p className="text-sm text-muted-foreground font-medium leading-relaxed">
              Your membership is still active. You can renew
              once it expires.
            </p>
          </div>
          <button
            onClick={() => navigate("/student/home")}
            className="w-full bg-primary text-primary-foreground rounded-xl py-3 text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Back to Home
          </button>
        </motion.div>
      </div>
    );

  if (!plan) return null;

  const finalPrice =
    plan.price - (plan.price * (plan.discount_pct || 0)) / 100;

  return (
    <div className="min-h-screen bg-background pb-20 text-left">
      <div className="max-w-7xl mx-auto px-6 pt-12">
        {membershipEndDate && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 flex items-start gap-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl px-5 py-4"
          >
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400 leading-relaxed">
              Your current membership is still active until{" "}
              <span className="font-bold">
                {new Date(membershipEndDate).toLocaleDateString(
                  "en-US",
                  {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  },
                )}
              </span>
              . Renewing now will extend your access from that
              date.
            </p>
          </motion.div>
        )}

        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-muted-foreground hover:text-primary transition-all mb-10 group"
        >
          <ChevronLeft
            size={14}
            className="group-hover:-translate-x-1 transition-transform"
          />
          Back
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-7 space-y-8"
          >
            <div className="space-y-2">
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tighter leading-none">
                Upgrade to{" "}
                <span className="text-primary">Premium.</span>
              </h1>
              <p className="text-muted-foreground font-medium text-sm">
                Enjoy unlimited access to all Nortis AI
                resources.
              </p>
            </div>

            <div className="bg-card border-2 border-border rounded-[2.5rem] p-8 shadow-xl relative overflow-hidden">
              <Crown className="absolute right-6 top-6 text-primary/20 w-12 h-12" />
              <h2 className="text-2xl font-semibold tracking-tight mb-2">
                {plan.name}
              </h2>
              <p className="text-xs font-semibold text-muted-foreground tracking-widest mb-6">
                Duration: {plan.duration_months} Month(s)
              </p>
              <ul className="space-y-3">
                {plan.features.map((f: string, i: number) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 text-sm font-medium"
                  >
                    <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 flex gap-4">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0 text-primary">
                <Zap size={20} fill="currentColor" />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground font-medium">
                Your membership will be activated automatically
                and the duration will be counted from when the
                payment is successfully verified.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-5 sticky top-28"
          >
            <div className="bg-card border-2 border-border rounded-[2rem] p-8 shadow-2xl space-y-8 relative overflow-hidden">
              <Lock className="absolute -right-4 -top-4 w-32 h-32 text-primary opacity-[0.03] -rotate-12" />
              <div className="space-y-6 relative z-10">
                <h3 className="text-xs font-semibold tracking-[0.2em] text-primary">
                  Order Summary
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-muted-foreground">
                      Base Price
                    </span>
                    <span className="text-base font-semibold text-muted-foreground line-through opacity-50">
                      {formatRupiah(plan.price)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-emerald-500">
                    <span className="text-sm font-semibold">
                      Discount ({plan.discount_pct}%)
                    </span>
                    <span className="text-sm font-semibold">
                      -
                      {formatRupiah(
                        (plan.price * plan.discount_pct) / 100,
                      )}
                    </span>
                  </div>
                  <div className="pt-6 border-t-2 border-dashed border-border flex justify-between items-end">
                    <div>
                      <p className="text-[10px] font-semibold text-primary mb-1">
                        Total Payment
                      </p>
                      <h4 className="text-4xl font-semibold tracking-tighter text-foreground">
                        {formatRupiah(finalPrice)}
                      </h4>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4">
                  <MidtransPayment
                    planId={plan.plan_id}
                    courseTitle={plan.name}
                    amount={finalPrice}
                    onSuccess={handlePaymentSuccess}
                    onPending={(id) => setActiveOrderId(id)}
                    onError={(err) => alert(err)}
                  />

                  <AnimatePresence>
                    {activeOrderId && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <PaymentStatusChecker
                          orderId={activeOrderId}
                          onStatusChange={(status) => {
                            if (
                              status === "settlement" ||
                              status === "capture"
                            ) {
                              handlePaymentSuccess(
                                activeOrderId,
                              );
                            }
                          }}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex flex-col items-center gap-3">
                    <div className="flex items-center gap-2 text-[10px] font-semibold tracking-widest text-muted-foreground">
                      <ShieldCheck
                        className="text-emerald-500"
                        size={14}
                      />
                      Secure 256-bit SSL Connection
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}