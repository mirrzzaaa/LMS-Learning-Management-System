import { motion } from "motion/react";
import { Button } from "../Button"; // Sesuaikan path-nya
import { ArrowRight, Sparkles, Rocket } from "lucide-react";
import { useNavigate } from "react-router";

interface CTASectionProps {
  isStudent?: boolean;
}

export function CTASection({
  isStudent = false,
}: CTASectionProps) {
  const navigate = useNavigate();

  return (
    <section className="relative py-16 bg-slate-50/50 overflow-hidden">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-[80px]" />
        <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-secondary/5 rounded-full blur-[80px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* MAIN CARD: Warna Hijau Primary dengan Gradient */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-primary via-primary to-primary/90 p-8 md:p-12 text-center shadow-2xl shadow-primary/20"
        >
          {/* Efek Cahaya di dalam Card */}
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-secondary/20 rounded-full blur-3xl" />

          {/* Decorative Elements - Dikecilkan */}
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="absolute top-6 left-8 opacity-40 hidden md:block"
          >
            <Sparkles className="w-8 h-8 text-secondary" />
          </motion.div>
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="absolute bottom-6 right-8 opacity-40 hidden md:block"
          >
            <Rocket className="w-8 h-8 text-white" />
          </motion.div>

          <div className="relative z-20 max-w-2xl mx-auto">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <h2 className="text-3xl md:text-4xl font-semibold mb-4 tracking-tight text-white leading-tight">
                {isStudent ? (
                  <>
                    Ready for Your{" "}
                    <span className="text-secondary">
                      Next Milestone?
                    </span>
                  </>
                ) : (
                  <>
                    Ready to{" "}
                    <span className="text-secondary">
                      Transform
                    </span>{" "}
                    Your Career?
                  </>
                )}
              </h2>

              <p className="text-base md:text-lg mb-8 text-white/80 leading-relaxed">
                {isStudent
                  ? "Your next breakthrough is just one module away. Keep pushing the boundaries of AI."
                  : "Join Nortis AI Academy today and start your journey with our world-class curriculum."}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <motion.div
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Button
                    variant="primary"
                    size="lg"
                    className="h-12 px-8 text-base font-semibold rounded-xl group shadow-lg"
                    onClick={() =>
                      navigate(
                        isStudent
                          ? "/student/mycourse" // Path remains the same if this is where your courses live
                          : "/register",
                      )
                    }
                  >
                    {isStudent
                      ? "My Course" // Changed from "My Classroom" to "My Course"
                      : "Start Learning"}
                    <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* Pattern halus biar card nggak flat banget */}
          <div className="absolute inset-0 opacity-[0.05] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/circuit-board.png')]"></div>
        </motion.div>
      </div>
    </section>
  );
}