import { useState, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";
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
import { AddCourseModal } from "../../components/coursemanagement/AddCourseModal";
import { useAuth } from "../../contexts/AuthContext";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { Input } from "../../components/ui/Input";
import { useCourses } from "../../hooks/useCourses";

interface Course {
  course_id: number;
  title: string;
  description: string;
  price: number;
  is_free: boolean;
  is_premium: boolean;
  approval_status: string;
  status: string;
  mentor_id: string;
  created_by: string;
  image_url?: string;
  categories?: {
    cat_name: string;
  };
}

export default function MentorCourseManagement() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // SESSION ID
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
  } = useCourses("mentor", user?.id);

  const [showAddCourseModal, setShowAddCourseModal] =
    useState(false);
  const [editingCourse, setEditingCourse] = useState<any>(null);

  const categoriesList = ["all", ...allCategories];

  const publishedCourses = courses.filter(
    (c: any) => c.status === "published",
  );
  const pendingCourses = courses.filter(
    (c: any) => c.status === "pending",
  );

  if (loading && courses.length === 0) {
    return (
      <LoadingSpinner
        fullScreen
        text="loading your courses..."
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8 ">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="My Course Management"
          description="Manage your teaching materials and content"
          icon={BookOpen}
          action={
            <Button
              onClick={() => {
                setEditingCourse(null);
                setShowAddCourseModal(true);
              }}
              variant="primary"
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Create new course
            </Button>
          }
        />

        <AnimatePresence mode="wait">
          {success && (
            <Alert
              variant="success"
              onClose={() => setSuccess("")}
              className="mb-6"
            >
              {success}
            </Alert>
          )}
          {error && (
            <Alert
              variant="error"
              onClose={() => setError("")}
              className="mb-6"
            >
              {error}
            </Alert>
          )}
        </AnimatePresence>

        <Card>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
            <Input
              icon={Search}
              type="text"
              placeholder="Search your courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl outline-none"
            >
              <option value="all">All access</option>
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
            title="Pending Review"
            value={pendingCourses.length}
            icon={Clock}
            color="warning"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.length > 0 ? (
            filteredCourses.map((course) => (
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
                      `/mentor/courses/${course.course_id}`,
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
                  <h3 className="font-semibold text-lg mb-1 line-clamp-1 ">
                    {course.title}
                  </h3>
                  <div className="mb-3">
                    <Badge
                      variant="primary"
                      size="sm"
                      className="text-[10px] font-semibold"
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
                        setEditingCourse(course);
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
            <div className="col-span-full w-full">
              <Card className="w-full p-12 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 bg-slate-50/50 rounded-[2rem]">
                <p className="text-muted-foreground font-medium uppercase tracking-widest text-xs">
                  No courses match your filters.
                </p>
              </Card>
            </div>
          )}
        </div>

        {showAddCourseModal && (
          <AddCourseModal
            onClose={() => {
              setShowAddCourseModal(false);
              setEditingCourse(null);
            }}
            onSuccess={fetchCourses}
            editCourse={editingCourse}
          />
        )}
      </div>
    </div>
  );
}