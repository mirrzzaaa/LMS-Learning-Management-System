import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import {
  Search,
  ChevronDown,
  BookOpen,
  ArrowUpDown,
  FilterX,
  ChevronLeft,
  Filter,
} from "lucide-react";
import { CourseCard } from "../CourseCard";
import { Button } from "../Button";
import { motion } from "motion/react";

export default function ExploreCoursesPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);

  // Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });
    fetchCategories();
    fetchCourses();
  }, [selectedCategory, sortBy, statusFilter]);

  async function fetchCategories() {
    const { data } = await supabase
      .from("categories")
      .select("*");
    if (data) setCategories(data);
  }

  async function fetchCourses() {
    try {
      setLoading(true);
      let query = supabase
        .from("courses")
        .select(`*, categories(cat_name)`)
        .eq("status", "published");

      if (selectedCategory !== "all") {
        query = query.eq("cat_id", selectedCategory);
      }

      if (statusFilter === "free") {
        query = query.eq("is_free", true);
      } else if (statusFilter === "premium") {
        query = query.eq("is_free", false);
      }

      const { data, error } = await query;
      if (error) throw error;

      // 🔥 1. Fetch Participant Counts
      const { data: progressData } = await supabase
        .from("user_course_progress")
        .select("course_id");

      const participantCounts: { [key: number]: number } = {};
      progressData?.forEach((record) => {
        const cid = record.course_id;
        participantCounts[cid] =
          (participantCounts[cid] || 0) + 1;
      });

      // 🔥 2. Fetch Ratings & Calculate Average
      const { data: reviewData } = await supabase
        .from("reviews")
        .select("course_id, rating");

      const courseRatings: {
        [key: number]: { sum: number; count: number };
      } = {};
      reviewData?.forEach((rev) => {
        const cid = rev.course_id;
        if (!courseRatings[cid])
          courseRatings[cid] = { sum: 0, count: 0 };
        courseRatings[cid].sum += rev.rating;
        courseRatings[cid].count += 1;
      });

      let processedData = data.map((course) => {
        const count = participantCounts[course.course_id] || 0;
        const ratingStats = courseRatings[course.course_id];
        const avgRating = ratingStats
          ? ratingStats.sum / ratingStats.count
          : 0;

        return {
          ...course,
          participant_count: count,
          average_rating: avgRating, // 🔥 Simpan avg rating di sini
        };
      });

      // Logic Sorting
      if (sortBy === "newest") {
        processedData.sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime(),
        );
      } else if (sortBy === "popular") {
        processedData.sort(
          (a, b) => b.participant_count - a.participant_count,
        );
      }

      setCourses(processedData);
    } catch (err) {
      console.error("Error fetching courses:", err);
    } finally {
      setLoading(false);
    }
  }

  const handleBackNavigation = async () => {
    const {
      data: { session: currentSession },
    } = await supabase.auth.getSession();
    if (currentSession) {
      navigate("/student/home#courses");
    } else {
      navigate("/#courses");
    }
    setTimeout(() => {
      const element = document.getElementById("courses");
      if (element)
        element.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const filteredCourses = courses.filter((c) =>
    c.title.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleEnrollAction = async (courseId: string) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      navigate(`/student/course-summary/${courseId}`);
    } else {
      navigate(`/course-summary/${courseId}`);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header Section */}
      <div className="bg-card border-b-2 border-border pt-32 pb-12 px-6 relative">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="absolute top-10 left-6">
            <Button
              variant="ghost"
              onClick={async () => {
                const {
                  data: { session },
                } = await supabase.auth.getSession();

                if (session) {
                  // 🔥 Jika Login /Studentbalikin ke Dashboard (history -1)
                  navigate(-1);
                } else {
                  // 🔥 Jika Guest/Public, kesection catalog #courses
                  navigate("/#courses");

                  // Kasih delay biar render Landing Page kelar
                  setTimeout(() => {
                    const element =
                      document.getElementById("courses");
                    if (element) {
                      element.scrollIntoView({
                        behavior: "smooth",
                      });
                    }
                  }, 100);
                }
              }}
              className="gap-2 font-semibold text-xs tracking-wider "
            >
              <ChevronLeft className="w-4 h-4" /> Back to
              Catalog
            </Button>
          </div>

          <div className="text-center space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-4xl md:text-5xl font-semibold mb-4">
                Explore All{" "}
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  Course
                </span>
              </h2>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                Curated selection of AI and technology courses.
                Master new skills with real-world projects.
              </p>
            </motion.div>
          </div>

          {/* Filters Grid */}
          <div className="bg-card rounded-2xl border-2 border-border p-6 shadow-lg space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <input
                  type="text"
                  placeholder="Search courses..."
                  value={searchTerm}
                  onChange={(e) =>
                    setSearchTerm(e.target.value)
                  }
                  className="w-full pl-10 pr-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-sm placeholder:text-muted-foreground transition-all"
                />
              </div>

              <div className="relative">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value)
                  }
                  className="w-full pl-10 pr-8 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-sm appearance-none cursor-pointer transition-all"
                >
                  <option value="all">All Access</option>
                  <option value="free">Free Courses</option>
                  <option value="premium">
                    Premium Courses
                  </option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>

              <div className="relative">
                <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={selectedCategory}
                  onChange={(e) =>
                    setSelectedCategory(e.target.value)
                  }
                  className="w-full pl-10 pr-8 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-sm appearance-none cursor-pointer transition-all"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.cat_id} value={cat.cat_id}>
                      {cat.cat_name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>

              <div className="relative">
                <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full pl-10 pr-8 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-sm appearance-none cursor-pointer transition-all"
                >
                  <option value="newest">Latest Release</option>
                  <option value="popular">Most Popular</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Content */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-[450px] bg-card rounded-2xl animate-pulse border-2 border-border shadow-sm"
              />
            ))}
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {filteredCourses.map((course, idx) => (
              <motion.div
                key={`${course.course_id}-${idx}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <CourseCard
                  title={course.title}
                  category={
                    course.categories?.cat_name || "General"
                  }
                  price={course.price || 0}
                  isPremium={!course.is_free}
                  description={course.description}
                  imageUrl={course.image_url}
                  participantCount={course.participant_count}
                  averageRating={course.average_rating}
                  courseId={course.course_id}
                  onEnroll={() =>
                    handleEnrollAction(course.course_id)
                  }
                />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-card rounded-2xl border-2 border-dashed border-border">
            <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FilterX className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold uppercase tracking-tight mb-2">
              No Courses Found
            </h3>
            <p className="text-muted-foreground text-sm mb-6">
              Try adjusting your filters or search keywords.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("all");
                setSortBy("newest");
                setStatusFilter("all");
              }}
              className="mt-8 rounded-full px-8 font-regular uppercase text-[10px] tracking-widest "
            >
              Reset All Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}