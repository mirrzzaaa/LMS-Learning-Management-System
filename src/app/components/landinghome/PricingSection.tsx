import { motion, AnimatePresence } from "motion/react";
import {
  Star,
  Check,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { Button } from "../Button";
import { supabase } from "/src/utils/supabase-client";

interface PricingSectionProps {
  plans?: any[]; // Ini hanya cadangan, kita akan prioritaskan DB
}

export function formatRupiah(price: number): string {
  if (price === 0) return "Free";
  const formatted = new Intl.NumberFormat("id-ID", {
    style: "decimal",
    minimumFractionDigits: 0,
  }).format(Math.round(price));
  return `Rp. ${formatted},-`;
}

export function PricingSection({
  plans: initialPlans = [],
}: PricingSectionProps) {
  const navigate = useNavigate();
  const [dbPlans, setDbPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [itemsToShow, setItemsToShow] = useState(3);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) setItemsToShow(1);
      else if (window.innerWidth < 1024) setItemsToShow(2);
      else setItemsToShow(3);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () =>
      window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    async function fetchPricing() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("membership_plans")
          .select("*")
          .eq("status", "active")
          .order("price", { ascending: true });

        if (error) throw error;

        // PAKSA STATE HANYA BERISI DATA DARI DATABASE
        setDbPlans(data || []);
      } catch (err) {
        console.error("Error fetching pricing plans:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchPricing();
  }, []);

  // PERUBAHAN DISINI: Jika dbPlans kosong dan masih loading, tampilkan loading saja.
  // Jika sudah tidak loading dan dbPlans ada, gunakan dbPlans.
  const displayPlans =
    dbPlans.length > 0 ? dbPlans : loading ? [] : initialPlans;
  const total = displayPlans.length;

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) =>
      prev >= total - itemsToShow ? 0 : prev + 1,
    );
  }, [total, itemsToShow]);

  const prevSlide = () => {
    setCurrentIndex((prev) =>
      prev <= 0 ? Math.max(0, total - itemsToShow) : prev - 1,
    );
  };

  useEffect(() => {
    if (total <= itemsToShow) return;
    const interval = setInterval(nextSlide, 6000);
    return () => clearInterval(interval);
  }, [total, nextSlide, itemsToShow]);

  if (loading && dbPlans.length === 0) return null; // Menghindari flickering data lama

  return (
    <section
      id="pricing"
      className="py-24 bg-slate-50/50overflow-hidden text-left"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Tetap Inggris */}
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-4xl md:text-5xl font-semibold tracking-tight mb-4">
            Choose Your{" "}
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent font-semibold">
              Learning Plan
            </span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto font-medium">
            Unlock premium features and accelerate your learning
            journey
          </p>
        </motion.div>

        <div className="relative">
          {total > itemsToShow && (
            <>
              <button
                onClick={prevSlide}
                className="absolute -left-6 top-1/2 -translate-y-1/2 z-30 p-2.5 rounded-full bg-white shadow-xl border border-slate-100 text-primary hover:scale-110 transition-all"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                onClick={nextSlide}
                className="absolute -right-6 top-1/2 -translate-y-1/2 z-30 p-2.5 rounded-full bg-white shadow-xl border border-slate-100 text-primary hover:scale-110 transition-all"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}

          <div className="overflow-hidden px-2 py-8">
            <motion.div
              className="flex gap-6"
              animate={{
                x: `calc(-${currentIndex * (100 / itemsToShow)}% - ${currentIndex * 1.5}rem)`,
              }}
              transition={{
                type: "spring",
                stiffness: 100,
                damping: 20,
              }}
            >
              {displayPlans.map((plan) => {
                // LOGIKA LIFETIME: Sesuai Database
                const isLifetime =
                  plan.duration_months === 0 ||
                  plan.duration_type === "lifetime";

                return (
                  <div
                    key={plan.plan_id}
                    className="flex-shrink-0"
                    style={{
                      width: `calc((100% / ${itemsToShow}) - (1.5rem * (${itemsToShow} - 1) / ${itemsToShow}))`,
                    }}
                  >
                    <motion.div
                      whileHover={{ y: -10 }}
                      className={`relative flex flex-col h-full bg-white rounded-[2rem] border-2 transition-all duration-300 p-8 text-center ${
                        plan.is_recommended
                          ? "border-primary shadow-2xl shadow-primary/10"
                          : "border-slate-100 shadow-lg"
                      }`}
                      style={{ minHeight: "560px" }}
                    >
                      {/* Label dari Database */}
                      {plan.is_recommended && (
                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
                          <span className="bg-primary text-white px-5 py-1.5 rounded-full text-[10px] font-semibold shadow-lg flex items-center gap-1.5 tracking-wide">
                            <Star className="w-3 h-3 fill-current" />{" "}
                            Recommended
                          </span>
                        </div>
                      )}

                      <div className="flex flex-col h-full">
                        <h3 className="text-lg font-semibold text-slate-900 mb-6 mt-2">
                          {plan.name}
                        </h3>

                        <div className="mb-6">
                          <div className="text-4xl font-semibold text-primary mb-1">
                            {formatRupiah(plan.price)}
                          </div>
                          {/* DURASI: Jika 0 tulis Lifetime, Jika tidak tulis angka database */}
                          <p className="text-[10px] text-slate-400 font-medium tracking-wide">
                            {isLifetime
                              ? "Lifetime"
                              : `per ${plan.duration_months} month(s)`}
                          </p>
                        </div>

                        {/* Saving Badge */}
                        {plan.discount_pct > 0 && (
                          <div className="mb-8">
                            <span className="bg-primary/10 text-primary border border-primary/20 px-4 py-1 rounded-full text-[10px] font-semibold">
                              Hemat {plan.discount_pct}%
                            </span>
                          </div>
                        )}

                        <ul className="space-y-4 mb-10 text-left flex-grow">
                          {plan.features?.map(
                            (feature: string, i: number) => (
                              <li
                                key={i}
                                className="flex items-start gap-3"
                              >
                                <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                                <span className="text-[13px] text-slate-600 leading-tight font-medium">
                                  {feature}
                                </span>
                              </li>
                            ),
                          )}
                        </ul>

                        <Button
                          variant={
                            plan.is_recommended
                              ? "primary"
                              : "ghost"
                          }
                          className="w-full py-4 rounded-2xl font-semibold group mt-auto border-2 border-primary text-black"
                          onClick={() =>
                            navigate(
                              `/student/payment-membership/${plan.plan_id}`,
                            )
                          }
                        >
                          Get Started
                          <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                        </Button>
                      </div>
                    </motion.div>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </div>

        {/* Indicators */}
        {total > itemsToShow && (
          <div className="flex justify-center gap-2.5 mt-10">
            {Array.from({
              length: Math.max(0, total - itemsToShow + 1),
            }).map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === currentIndex ? "w-10 bg-primary" : "w-2.5 bg-slate-200"}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}