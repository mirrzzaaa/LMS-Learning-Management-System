import { motion } from "motion/react";
import {
  Sparkles,
  ArrowRight,
  Users,
  Award,
} from "lucide-react";
import { Button } from "../Button";
import { useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";

function FloatingElement({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.div
      animate={{ y: [-10, 10, -10] }}
      transition={{
        duration: 4,
        repeat: Infinity,
        ease: "easeInOut",
        delay,
      }}
    >
      {children}
    </motion.div>
  );
}

export function HeroSection() {
  const navigate = useNavigate();
  const [heroStats, setHeroStats] = useState({
    activeLearners: 0,
    expertMentors: 0,
  });

  useEffect(() => {
    async function fetchHeroStats() {
      try {
        const [studentsRes, mentorsRes] = await Promise.all([
          supabase
            .from("users")
            .select("*", { count: "exact", head: true })
            .eq("role_id", 3),

          supabase
            .from("users")
            .select("*", { count: "exact", head: true })
            .eq("role_id", 2),
        ]);

        setHeroStats({
          activeLearners: studentsRes.count ?? 0,
          expertMentors: mentorsRes.count ?? 0,
        });
      } catch (err) {
        console.error("Error fetching hero stats:", err);
      }
    }

    fetchHeroStats();
  }, []);

  function formatCount(n: number): string {
    if (n >= 1000)
      return `${(n / 1000).toFixed(1).replace(".0", "")}K+`;
    if (n === 0) return "0";
    return `${n}+`;
  }

  return (
    <section
      id="hero"
      className="relative bg-slate-50/50 text-slate-900 py-14 overflow-hidden"
    >
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute top-20 right-20 w-72 h-72 bg-primary/5 rounded-full blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute bottom-20 left-20 w-96 h-96 bg-primary/5 rounded-full blur-3xl"
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.5, 0.3, 0.5],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1,
          }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <motion.div
              className="inline-flex items-center gap-2 bg-primary/10 backdrop-blur-sm px-4 py-2 rounded-full mb-6 border border-primary/20"
              whileHover={{ scale: 1.05 }}
              transition={{ type: "spring", stiffness: 400 }}
            >
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-primary">
                AI-Powered Learning Platform
              </span>
            </motion.div>

            <motion.h2
              className="text-5xl lg:text-6xl font-semibold mb-6 leading-tight text-slate-900"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8 }}
            >
              Master AI & Technology with{" "}
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Expert-Led Courses
              </span>
            </motion.h2>

            <motion.p
              className="text-xl mb-8 text-slate-600"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.8 }}
            >
              Join thousands of learners advancing their careers
              through cutting-edge AI education. Learn at your
              own pace with personalized AI assistance.
            </motion.p>

            <motion.div
              className="flex flex-wrap gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
            >
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  variant="primary"
                  size="lg"
                  className="shadow-xl shadow-primary/20 hover:shadow-2xl hover:shadow-primary/30 transition-all group"
                  onClick={() => {
                    document
                      .getElementById("courses")
                      .scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Explore Courses
                  <motion.span
                    className="inline-block ml-2"
                    animate={{ x: [0, 5, 0] }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                    }}
                  >
                    <ArrowRight className="w-5 h-5" />
                  </motion.span>
                </Button>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  size="lg"
                  variant="ghost"
                  className="text-slate-700 border border-slate-400 text-sm font-medium px-6"
                  onClick={() => {
                    document
                      .getElementById("faq")
                      .scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <span>Learn More</span>
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>

          <motion.div
            className="relative"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.8,
              ease: "easeOut",
              delay: 0.3,
            }}
          >
            <FloatingElement delay={0}>
              <div className="rounded-2xl overflow-hidden shadow-2xl border-4 border-primary/10 transform hover:scale-105 transition-transform duration-500">
                <img
                  src="https://images.unsplash.com/photo-1675557009483-e6cf3867976b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhcnRpZmljaWFsJTIwaW50ZWxsaWdlbmNlJTIwbGVhcm5pbmclMjB0ZWNobm9sb2d5fGVufDF8fHx8MTc3MTgxMjIwMXww&ixlib=rb-4.1.0&q=80&w=1080"
                  alt="AI Learning"
                  className="w-full h-96 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-white/20 to-transparent" />
              </div>
            </FloatingElement>

            <motion.div
              className="absolute -bottom-6 -left-6 bg-white rounded-xl p-4 shadow-xl border border-slate-100"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1, duration: 0.5 }}
              whileHover={{ scale: 1.1 }}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <div className="text-2xl font-semibold text-slate-900">
                    {formatCount(heroStats.activeLearners)}
                  </div>
                  <div className="text-sm text-slate-500">
                    Active Learners
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              className="absolute -top-6 -right-6 bg-white rounded-xl p-4 shadow-xl border border-slate-100"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1.2, duration: 0.5 }}
              whileHover={{ scale: 1.1 }}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Award className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <div className="text-2xl font-semibold text-slate-900">
                    {formatCount(heroStats.expertMentors)}
                  </div>
                  <div className="text-sm text-slate-500">
                    Expert Mentors
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}