import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import {
  ChevronLeft,
  ShieldCheck,
  Lock,
  Zap,
} from "lucide-react";
import { formatRupiah } from "/src/utils/formatPrice";
import { motion, AnimatePresence } from "motion/react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { PaymentDetailCard } from "../../components/payment/PaymentDetailCard";
import { MidtransPayment } from "../../components/payment/MidtransPayment";
import { PaymentStatusChecker } from "../../components/payment/PaymentStatusChecker";

export default function StudentPayment() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeOrderId, setActiveOrderId] = useState<
    string | null
  >(null); // State for tracker

  useEffect(() => {
    if (!courseId || isNaN(Number(courseId))) {
      navigate("/student/home");
      return;
    }
    fetchData();
  }, [courseId]);

  async function fetchData() {
    try {
      setLoading(true);
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!authUser) return navigate("/login");
      setUser(authUser);

      const { data: courseData, error } = await supabase
        .from("courses")
        .select("*")
        .eq("course_id", Number(courseId))
        .single();

      if (error || !courseData)
        throw new Error("Course not found");

      if (courseData.price === 0 || courseData.is_free) {
        navigate(`/student/course-summary/${courseId}`);
        return;
      }

      setCourse(courseData);
    } catch (err) {
      console.error("❌ Error loading payment page:", err);
      alert("Failed to load payment details.");
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }

  const handlePaymentSuccess = async (orderId: string) => {
    try {
      if (!user || !course) return;

      // Verifikasi status payment dari DB (bukan hanya dari callback Midtrans)
      const { data: transaction } = await supabase
        .from("transactions")
        .select("status")
        .eq("order_id", orderId)
        .single();

      // Kalau webhook belum update DB, poll sebentar (max 5x)
      let retries = 0;
      let txStatus = transaction?.status;

      while (
        txStatus !== "settlement" &&
        txStatus !== "capture" &&
        retries < 5
      ) {
        await new Promise((r) => setTimeout(r, 2000)); // tunggu 2 detik
        const { data: retryTx } = await supabase
          .from("transactions")
          .select("status")
          .eq("order_id", orderId)
          .single();
        txStatus = retryTx?.status;
        retries++;
      }

      if (txStatus !== "settlement" && txStatus !== "capture") {
        alert(
          "Payment has not been confirmed. Please try again in a few minutes.",
        );
        return;
      }

      // Baru enroll setelah status terkonfirmasi dari DB
      await supabase.from("user_course_progress").upsert(
        {
          user_id: user.id,
          course_id: course.course_id,
          is_completed: false,
        },
        { onConflict: "user_id,course_id" },
      );

      navigate(`/student/course/${course.course_id}`);
    } catch (err: any) {
      alert(
        "Activation failed. Contact support with Order ID: " +
          orderId,
      );
    }
  };

  const handlePaymentPending = (orderId: string) => {
    // Save orderId so PaymentStatusChecker appears in UI
    setActiveOrderId(orderId);
  };

  const handlePaymentError = (error: string) => {
    alert(`Payment encountered an issue: ${error}`);
    setActiveOrderId(null); // Reset tracker if error
  };

  if (loading)
    return (
      <LoadingSpinner
        fullScreen
        text="Securing your transaction..."
      />
    );
  if (!course) return null;

  return (
    <div className="min-h-screen bg-background pb-20 text-left">
      <div className="max-w-7xl mx-auto px-6 pt-12">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-muted-foreground hover:text-primary transition-all mb-10 group"
        >
          <ChevronLeft
            size={14}
            className="group-hover:-translate-x-1 transition-transform"
          />
          Back to Course Details
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* LEFT SIDE */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-7 space-y-8"
          >
            <div className="space-y-2">
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tighter leading-none">
                Checkout{" "}
                <span className="text-primary">
                  Securely.
                </span>
              </h1>
              <p className="text-muted-foreground font-medium text-sm">
                One more step to unlock unlimited access to this
                exclusive content.
              </p>
            </div>

            <PaymentDetailCard
              course={{
                title: course.title,
                price: course.price,
                image_url: course.image_url,
              }}
              user={{
                name:
                  user?.user_metadata?.full_name ||
                  user?.email.split("@")[0],
                email: user?.email,
              }}
            />

            <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 flex gap-4">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0 text-primary">
                <Zap size={20} fill="currentColor" />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground font-medium">
                Access will be immediately unlocked after your
                payment is automatically verified by our system
                through Midtrans.
              </p>
            </div>
          </motion.div>

          {/* RIGHT SIDE */}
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
                      Course Fee
                    </span>
                    <span className="text-base font-semibold text-foreground">
                      {formatRupiah(course.price)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-muted-foreground">
                      Admin Service
                    </span>
                    <span className="text-sm font-semibold text-emerald-500 tracking-tighter">
                      FREE
                    </span>
                  </div>
                  <div className="pt-6 border-t-2 border-dashed border-border flex justify-between items-end">
                    <div>
                      <p className="text-[10px] font-semibold text-primary mb-1">
                        Total Payment
                      </p>
                      <h4 className="text-4xl font-semibold tracking-tighter text-foreground">
                        {formatRupiah(course.price)}
                      </h4>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4">
                  <MidtransPayment
                    courseId={course.course_id}
                    courseTitle={course.title}
                    amount={course.price}
                    onSuccess={handlePaymentSuccess}
                    onPending={handlePaymentPending}
                    onError={handlePaymentError}
                  />

                  {/* REAL-TIME STATUS TRACKER (Appears when ID is available) */}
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
                          onStatusChange={(newStatus) => {
                            if (
                              newStatus === "settlement" ||
                              newStatus === "capture"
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
            <p className="mt-6 text-center text-[10px] text-muted-foreground font-semibold tracking-widest opacity-50">
              Need help? Contact support@nortis.ai
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}