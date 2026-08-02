import { useState, useEffect } from "react";
import { useCourses } from "../../hooks/useCourses";
import { AddCourseModal } from "../../components/coursemanagement/AddCourseModal";
import { Button } from "../../components/Button";
import {
  BookOpen,
  Plus,
  Edit,
  Trash2,
  Search,
  Zap,
  Crown,
  Filter,
  TrendingUp,
  Clock,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { Input } from "../../components/ui/Input";

export default function AdminCourseManagement() {
  const navigate = useNavigate();

  // 🔥 SESSION CHECK (Sama kayak Mentor)
  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (!sessionId) {
      navigate("/login");
    }
  }, [navigate]);

  const {
    courses,
    filteredCourses,
    allCategories,
    loading,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    success,
    setSuccess,
    error,
    setError,
    fetchCourses,
    handleDelete,
  } = useCourses("admin"); //Explicitly set role admin

  const [showAddCourseModal, setShowAddCourseModal] =
    useState(false);
  const [viewingCourse, setViewingCourse] = useState<any>(null);

  const categoriesList = ["All", ...allCategories];

  const publishedCourses = courses.filter(
    (c: any) => c.status === "Published",
  );
  const pendingCourses = courses.filter(
    (c: any) => c.status === "Pending",
  );

  if (loading && courses.length === 0)
    return (
      <LoadingSpinner fullScreen text="loading courses..." />
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8 italic">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="Admin Course Management"
          description="Manage all courses on the platform"
          icon={BookOpen}
          action={
            <Button
              onClick={() => {
                setViewingCourse(null);
                setShowAddCourseModal(true);
              }}
              variant="primary"
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add course
            </Button>
          }
        />

        {/* Container Wrapper untuk Pop-up */}
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[9999] w-full max-w-md px-4 pointer-events-none">
          <AnimatePresence mode="wait">
            {success && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="pointer-events-auto"
              >
                <Alert
                  variant="success"
                  onClose={() => setSuccess("")}
                  className="shadow-2xl border-2 border-emerald-500/20"
                >
                  {success}
                </Alert>
              </motion.div>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="pointer-events-auto"
              >
                <Alert
                  variant="error"
                  onClose={() => setError("")}
                  className="shadow-2xl border-2 border-red-500/20"
                >
                  {error}
                </Alert>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Card>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
            <Input
              icon={Search}
              type="text"
              placeholder="Search courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl outline-none"
            >
              <option value="All">All access</option>
              <option value="free">Free</option>
              <option value="premium">Premium</option>
            </select>
            <div className="flex items-center gap-2 bg-background border-2 border-border px-3 rounded-xl">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value)
                }
                className="w-full bg-transparent py-3 text-sm outline-none capitalize"
              >
                {categoriesList.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "all" ? "all categories" : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {/* STAT CARDS (Sama kayak Mentor) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total Courses"
            value={courses.length}
            icon={BookOpen}
            color="primary"
          />
          <StatCard
            title="Published"
            value={publishedCourses.length}
            icon={TrendingUp}
            color="success"
          />
          <StatCard
            title="Pending review"
            value={pendingCourses.length}
            icon={Clock}
            color="warning"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.length > 0 ? (
            filteredCourses.map((course: any) => (
              <motion.div
                key={course.course_id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ y: -4 }}
                className="bg-card rounded-2xl border-2 border-border overflow-hidden hover:shadow-xl transition-all cursor-pointer flex flex-col"
              >
                <div
                  className="h-48 bg-muted relative overflow-hidden"
                  onClick={() =>
                    navigate(
                      `/admin/courses/${course.course_id}`,
                    )
                  }
                >
                  {course.image_url ? (
                    <img
                      src={course.image_url}
                      alt={course.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen className="w-12 h-12 text-primary/30" />
                    </div>
                  )}
                  <div className="absolute top-3 right-3">
                    <Badge
                      variant={
                        course.is_free ? "success" : "warning"
                      }
                    >
                      {course.is_free ? "free" : "premium"}
                    </Badge>
                  </div>
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <h3 className="font-semibold text-lg mb-1 line-clamp-1">
                    {course.title}
                  </h3>
                  <div className="mb-3">
                    <Badge
                      variant="primary"
                      size="sm"
                      className="text-[10px] font-semibold  font-normalcase"
                    >
                      {course.categories?.cat_name || "general"}
                    </Badge>
                  </div>
                  <div
                    className="text-sm text-muted-foreground mb-4 line-clamp-2 "
                    dangerouslySetInnerHTML={{
                      __html: course.description,
                    }}
                  />
                  <div className="flex gap-2 mt-auto">
                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        setViewingCourse(course);
                        setShowAddCourseModal(true);
                      }}
                      variant="ghost"
                      size="sm"
                      className="flex-1 border-2 border-primary"
                    >
                      <Edit className="w-4 h-4 mr-2" /> edit
                    </Button>
                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(course.course_id);
                      }}
                      variant="ghost"
                      size="sm"
                      className="text-destructive border-2 border-primary"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="col-span-full text-center py-20">
              <Card>
                <p className="text-muted-foreground">
                  no courses match your filters.
                </p>
              </Card>
            </div>
          )}
        </div>

        {showAddCourseModal && (
          <AddCourseModal
            onClose={() => {
              setShowAddCourseModal(false);
              setViewingCourse(null);
            }}
            onSuccess={fetchCourses}
            editCourse={viewingCourse}
          />
        )}
      </div>
    </div>
  );
}