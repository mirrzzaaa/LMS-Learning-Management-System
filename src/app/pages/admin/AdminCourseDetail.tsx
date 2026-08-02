import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import {
  publicApiCall,
  supabase,
} from "/src/utils/supabase-client";
import {
  BookOpen,
  Users,
  ChevronLeft,
  MessageSquare,
} from "lucide-react";
import { ContentManager } from "../../components/coursedetail/ContentManager";
import { ParticipantTracker } from "../../components/coursedetail/ParticipantTracker";
import { ReviewManager } from "../../components/coursedetail/ReviewManager";

export default function AdminCourseDetail() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("content");
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ratingStats, setRatingStats] = useState({
    avg: 0,
    total: 0,
  });

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (sessionId && courseId) {
      fetchCourseDetails();
      fetchRatingStats();
    } else if (!sessionId) {
      navigate("/login");
    }
  }, [courseId]);

  async function fetchCourseDetails() {
    try {
      setLoading(true);
      setError(null);
      const response = await publicApiCall(
        `/admin/courses/${courseId}/full-details`,
      );
      setCourse(response?.data || response);
    } catch (err: any) {
      setError(err.message || "Failed to load course details");
    } finally {
      setLoading(false);
    }
  }

  async function fetchRatingStats() {
    try {
      const { data } = await supabase
        .from("reviews")
        .select("rating")
        .eq("course_id", Number(courseId));
      if (data && data.length > 0) {
        const avg =
          data.reduce((acc, curr) => acc + curr.rating, 0) /
          data.length;
        setRatingStats({ avg, total: data.length });
      }
    } catch (err) {
      console.error(err);
    }
  }

  if (loading)
    return (
      <div className="p-20 text-center animate-pulse text-primary font-bold">
        Loading...
      </div>
    );
  if (error)
    return (
      <div className="p-20 text-center text-destructive font-bold">
        {error}
      </div>
    );

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* 🔥 Header Section: Responsive Stack */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        {/* Kiri: Back Button + Title & ID */}
        <div className="flex items-start gap-4 text-left w-full lg:w-auto">
          <button
            onClick={() => navigate("/admin/courses")}
            className="p-2 hover:bg-muted rounded-xl transition-all shrink-0 mt-1"
          >
            <ChevronLeft className="w-6 h-6 md:w-8 md:h-8 text-muted-foreground" />
          </button>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-3 flex-wrap leading-none">
              <h1 className="text-2xl md:text-3xl font-semibold tracking-tighter truncate">
                {course?.title || "Untitled Course"}
              </h1>

              {course?.status && (
                <span
                  className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-[9px] md:text-[10px] font-semibold tracking-widest border shrink-0 ${
                    course.status === "published"
                      ? "bg-emerald-50 text-emerald-600 border-emerald-500/20"
                      : "bg-amber-50 text-amber-600 border-amber-500/20"
                  }`}
                >
                  {course.status}
                </span>
              )}
            </div>

            <p className="text-muted-foreground mt-1 text-xs md:text-sm font-semibold tracking-tight">
              Course ID:{" "}
              <span className="font-mono text-primary">
                {courseId}
              </span>
            </p>
          </div>
        </div>

        {/* 🔥 Kanan: Tab Switcher (Scrollable on Mobile) */}
        <div className="w-full lg:w-auto overflow-x-auto no-scrollbar">
          <div className="flex bg-muted p-1 rounded-xl border border-border/50 min-w-max">
            {[
              {
                id: "content",
                icon: BookOpen,
                label: "Content",
              },
              {
                id: "participants",
                icon: Users,
                label: "Participants",
              },
              {
                id: "reviews",
                icon: MessageSquare,
                label: "Reviews",
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all text-sm md:text-base ${
                  activeTab === tab.id
                    ? "bg-background shadow-md font-semibold text-primary border border-border/10"
                    : "text-muted-foreground font-bold hover:text-foreground"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 🔥 Content Section */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
        {activeTab === "content" && (
          <ContentManager
            structure={course?.structure || []}
            courseId={courseId}
            onRefresh={fetchCourseDetails}
          />
        )}
        {activeTab === "participants" && (
          <ParticipantTracker courseId={courseId} />
        )}
        {activeTab === "reviews" && (
          <ReviewManager
            courseId={courseId}
            ratingStats={ratingStats}
          />
        )}
      </div>
    </div>
  );
}