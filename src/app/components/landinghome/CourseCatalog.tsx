import { motion } from "motion/react";
import { CourseCard } from "../CourseCard";
import { useNavigate } from "react-router";
import { Button } from "../Button";
import { ArrowRight } from "lucide-react";
import { supabase } from "/src/utils/supabase-client";
import { useState, useEffect } from "react";

interface CourseCatalogProps {
  courses: any[];
  loading?: boolean;
  onEnrollAction: (courseId?: string) => void;
  getCategoryName: (categoryId: any) => string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100 },
  },
};

export function CourseCatalog({
  courses,
  loading,
  onEnrollAction,
  getCategoryName,
}: CourseCatalogProps) {
  const navigate = useNavigate();
  const [participantCounts, setParticipantCounts] = useState<{
    [key: number]: number;
  }>({});
  // State to store average rating
  const [courseRatings, setCourseRatings] = useState<{
    [key: number]: number;
  }>({});

  useEffect(() => {
    async function fetchStats() {
      try {
        // 1. Fetch Participant Counts
        const { data: participantData } = await supabase
          .from("user_course_progress")
          .select("course_id");

        if (participantData) {
          const counts: { [key: number]: number } = {};
          participantData.forEach((record) => {
            const cid = record.course_id;
            counts[cid] = (counts[cid] || 0) + 1;
          });
          setParticipantCounts(counts);
        }

        // 2. Fetch Ratings and calculate average
        const { data: reviewData } = await supabase
          .from("reviews")
          .select("course_id, rating");

        if (reviewData) {
          const totals: {
            [key: number]: { sum: number; count: number };
          } = {};
          reviewData.forEach((rev) => {
            const cid = rev.course_id;
            if (!totals[cid])
              totals[cid] = { sum: 0, count: 0 };
            totals[cid].sum += rev.rating;
            totals[cid].count += 1;
          });

          const averages: { [key: number]: number } = {};
          Object.keys(totals).forEach((cid: any) => {
            averages[cid] = totals[cid].sum / totals[cid].count;
          });
          setCourseRatings(averages);
        }
      } catch (err) {
        console.error("Error fetching course stats:", err);
      }
    }

    if (courses.length > 0) {
      fetchStats();
    }
  }, [courses]);

  const latestCourses = [...courses]
    .sort(
      (a, b) =>
        new Date(b.created_at || 0).getTime() -
        new Date(a.created_at || 0).getTime(),
    )
    .slice(0, 3);

  return (
    <section id="courses" className="py-20 bg-slate-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-16 space-y-4">
          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-4xl md:text-5xl font-semibold mb-2">
                Explore Our{""}
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  Courses?
                </span>
              </h2>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                Choose from our curated selection of AI and
                technology courses
              </p>
            </motion.div>
          </div>

          {!loading && courses.length > 0 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex justify-end w-full"
            >
              <Button
                variant="ghost"
                onClick={() => navigate("/explore-courses")}
                className="group gap-1 font-semibold normal-case tracking-normal text-[12px] h-auto py-2 hover:bg-transparent text-primary"
              >
                Explore Courses
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </Button>
            </motion.div>
          )}
        </div>

        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {latestCourses.length > 0 ? (
            latestCourses.map((course) => {
              const courseId = course.course_id || course.id;
              const count = participantCounts[courseId] || 0;
              const rating = courseRatings[courseId] || 0; // 🔥 Ambil rating

              return (
                <motion.div
                  key={courseId}
                  variants={itemVariants}
                >
                  <CourseCard
                    title={course.title}
                    category={getCategoryName(
                      course.cat_id || course.category_id,
                    )}
                    description={course.description}
                    price={course.price || 0}
                    isPremium={!course.is_free}
                    imageUrl={course.image_url}
                    courseId={courseId}
                    onEnroll={() => onEnrollAction(courseId)}
                    participantCount={count}
                    averageRating={rating}
                  />
                </motion.div>
              );
            })
          ) : (
            <div className="col-span-full text-center py-10">
              {loading ? (
                <p className="text-muted-foreground animate-pulse">
                  Loading amazing courses...
                </p>
              ) : (
                <p className="text-muted-foreground">
                  No courses currently published. Check back
                  soon!
                </p>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}