import { motion, useInView } from "motion/react";
import { useRef, useState, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";

function AnimatedCounter({
  end,
  duration = 2,
  suffix = "",
  decimals = 0,
}: {
  end: number;
  duration?: number;
  suffix?: string;
  decimals?: number;
}) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (!isInView) return;
    let startTime: number | null = null;
    const animate = (currentTime: number) => {
      if (startTime === null) startTime = currentTime;
      const progress = Math.min(
        (currentTime - startTime) / (duration * 1000),
        1,
      );
      setCount(parseFloat((progress * end).toFixed(decimals)));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [end, duration, isInView, decimals]);

  return (
    <span ref={ref}>
      {count.toLocaleString("id-ID", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

export function StatsSection() {
  const statsRef = useRef(null);
  const isStatsInView = useInView(statsRef, { once: true });

  const [stats, setStats] = useState({
    students: 0,
    courses: 0,
    successRate: 0,
    avgRating: 0,
  });

  useEffect(() => {
    async function fetchStats() {
      try {
        const [
          studentsRes,
          coursesRes,
          completedRes,
          totalProgressRes,
          reviewsRes,
        ] = await Promise.all([
          supabase
            .from("users")
            .select("*", { count: "exact", head: true })
            .eq("role_id", 3),

          supabase
            .from("courses")
            .select("*", { count: "exact", head: true })
            .eq("status", "published"),

          supabase
            .from("user_course_progress")
            .select("*", { count: "exact", head: true })
            .eq("is_completed", true),

          supabase
            .from("user_course_progress")
            .select("*", { count: "exact", head: true }),

          supabase.from("reviews").select("rating"),
        ]);

        const totalStudents = studentsRes.count ?? 0;
        const totalCourses = coursesRes.count ?? 0;
        const completed = completedRes.count ?? 0;
        const totalProgress = totalProgressRes.count ?? 0;

        const successRate =
          totalProgress > 0
            ? Math.round((completed / totalProgress) * 100)
            : 0;

        const reviews = reviewsRes.data ?? [];
        const avgRating =
          reviews.length > 0
            ? parseFloat(
                (
                  reviews.reduce(
                    (sum, r) => sum + r.rating,
                    0,
                  ) / reviews.length
                ).toFixed(1),
              )
            : 0;

        setStats({
          students: totalStudents,
          courses: totalCourses,
          successRate,
          avgRating,
        });
      } catch (err) {
        console.error("Error fetching stats:", err);
      }
    }

    fetchStats();
  }, []);

  const statsData = [
    {
      label: "Students Enrolled",
      value: stats.students,
      suffix: "+",
      decimals: 0,
    },
    {
      label: "Expert Courses",
      value: stats.courses,
      suffix: "+",
      decimals: 0,
    },
    {
      label: "Success Rate",
      value: stats.successRate,
      suffix: "%",
      decimals: 0,
    },
    {
      label: "Average Rating",
      value: stats.avgRating,
      suffix: "/5",
      decimals: 1,
    },
  ];

  return (
    <section ref={statsRef} className="py-16 bg-slate-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isStatsInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="bg-white border border-slate-100 shadow-xl shadow-slate-200/50 p-8 md:p-12 rounded-[18px]"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-100">
            {statsData.map((stat, i) => (
              <div
                key={i}
                className="flex flex-col items-center justify-center px-4 py-6 md:py-0 first:pt-0 last:pb-0"
              >
                <div className="text-3xl md:text-5xl font-semibold text-slate-900 mb-2 tracking-tight">
                  {isStatsInView && (
                    <AnimatedCounter
                      end={stat.value}
                      suffix={stat.suffix}
                      decimals={stat.decimals}
                    />
                  )}
                </div>
                <div className="text-xs md:text-sm text-slate-500 font-semibold tracking-[0.15em] text-center">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}