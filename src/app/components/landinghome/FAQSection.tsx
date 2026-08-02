import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown } from "lucide-react";
import { supabase } from "/src/utils/supabase-client"; // Sesuaikan path ini dengan project kamu

export function FAQSection() {
  const [faqs, setFaqs] = useState<any[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(
    0,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchFaqs() {
      try {
        const { data, error } = await supabase
          .from("faqs")
          .select("*")
          .eq("is_active", true)
          .order("order_index", { ascending: true });

        if (error) throw error;
        if (data) setFaqs(data);
      } catch (err) {
        console.error("Error loading FAQs:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchFaqs();
  }, []);

  // Jika data sedang dimuat dan belum ada data, kita sembunyikan section atau bisa pasang skeleton
  if (loading && faqs.length === 0) return null;

  return (
    <section id="faq" className="py-20 bg-slate-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-5xl font-semibold text-foreground whitespace-nowrap"
          >
            Frequently Asked{" "}
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Questions
            </span>
          </motion.h2>
        </div>

        {/* Accordion List */}
        <div className="grid grid-cols-1 gap-4">
          {faqs.map((faq, index) => (
            <motion.div
              key={faq.faq_id || index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className={`border rounded-2xl overflow-hidden transition-all duration-300 ${
                activeIndex === index
                  ? "border-primary shadow-lg shadow-primary/5 bg-muted/5"
                  : "border-border bg-white"
              }`}
            >
              <button
                onClick={() =>
                  setActiveIndex(
                    activeIndex === index ? null : index,
                  )
                }
                className="w-full flex items-center justify-between p-6 md:p-8 text-left hover:bg-muted/30 transition-colors"
              >
                <span
                  className={`font-semibold text-lg md:text-xl ${
                    activeIndex === index
                      ? "text-primary"
                      : "text-foreground"
                  }`}
                >
                  {faq.question}
                </span>
                <div
                  className={`p-2 rounded-full transition-colors ${
                    activeIndex === index
                      ? "bg-primary/10"
                      : "bg-muted"
                  }`}
                >
                  <ChevronDown
                    className={`w-5 h-5 transition-transform duration-300 ${
                      activeIndex === index
                        ? "rotate-180 text-primary"
                        : "text-muted-foreground"
                    }`}
                  />
                </div>
              </button>

              <AnimatePresence>
                {activeIndex === index && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{
                      duration: 0.3,
                      ease: "easeInOut",
                    }}
                  >
                    <div className="px-6 md:px-8 pb-8 text-muted-foreground text-lg leading-relaxed max-w-5xl">
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}