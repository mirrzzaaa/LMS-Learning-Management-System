import { useState, useEffect } from "react";
import {
  useParams,
  useNavigate,
  useLocation,
} from "react-router";
import { supabase } from "/src/utils/supabase-client";
import {
  BookOpen,
  Users,
  ChevronLeft,
  MessageSquare,
  Star,
  TrendingUp,
} from "lucide-react";
import { Button } from "../../components/Button";
import { ContentManager } from "../../components/coursedetail/ContentManager";
import { CourseReviewList } from "../../components/review/CourseReviewList";
import { useManagementCourseDetail } from "../../hooks/useManagementCourseDetail";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";

export default function CourseDetail() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("content");

  // 🔥 Hook sakti (Udah include logic allItems & sorting created_at)
  const { course, loading, error, ratingStats, refresh } =
    useManagementCourseDetail(courseId);

  const isMentorPath = location.pathname.startsWith("/mentor");
  const isMentor = location.pathname.startsWith("/mentor");
  const backPath = isMentor ? "/mentor" : "/admin/courses";

  // 🔥 PROTEKSI SESSION
  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (!sessionId) {
      navigate("/login");
      return;
    }
    // Jika login ada, hook useManagementCourseDetail otomatis jalan karena ada courseId
  }, [courseId, navigate]);

  if (loading) {
    return <LoadingSpinner fullScreen text="loading..." />;
  }

  if (error)
    return (
      <div className="p-20 text-center">
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-6 max-w-md mx-auto italic">
          <p className="text-destructive font-black uppercase mb-2">
            Error
          </p>
          <p className="text-sm">{error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => refresh()}
          >
            Try Again
          </Button>
        </div>
      </div>
    );

  return (
    <div className="p-6 lg:p-8 space-y-6 italic">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <button
            // 🔥 Sekarang dinamis: Admin balik ke list course admin, Mentor balik ke dashboard mentor
            onClick={() => navigate(backPath)}
            className="p-2 hover:bg-muted rounded-xl transition-all"
          >
            <ChevronLeft className="w-8 h-8 text-muted-foreground" />
          </button>
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tighter">
              {course?.title || "Untitled Course"}
            </h1>
            <p className="text-muted-foreground text-xs  font-bold">
              Course ID:{" "}
              <span className="font-mono text-primary">
                {courseId}
              </span>
            </p>
          </div>
        </div>

        <div className="flex bg-muted p-1 rounded-xl border border-border/50">
          {[
            { id: "content", label: "Content", icon: BookOpen },
            {
              id: "participants",
              label: "Participants",
              icon: Users,
            },
            {
              id: "reviews",
              label: "Reviews",
              icon: MessageSquare,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all text-sm font-bold ${
                activeTab === tab.id
                  ? "bg-background shadow-md text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="w-4 h-4" /> {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Contents */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
        {activeTab === "content" && (
          <ContentManager
            structure={course?.structure || []}
            courseId={courseId}
            onRefresh={refresh}
          />
        )}

        {activeTab === "participants" && (
          <ParticipantTracker courseId={courseId} />
        )}

        {activeTab === "reviews" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-card border-2 border-border rounded-2xl p-6 flex flex-col items-center justify-center shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">
                  Average Rating
                </p>
                <div className="flex items-center gap-3">
                  <span className="text-5xl font-black">
                    {ratingStats.avg.toFixed(1)}
                  </span>
                  <div className="flex flex-col">
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={16}
                          className={
                            i < Math.round(ratingStats.avg)
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-200"
                          }
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-bold text-muted-foreground mt-1 uppercase">
                      Based on {ratingStats.total} reviews
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <CourseReviewList courseId={Number(courseId)} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ParticipantTracker({
  courseId,
}: {
  courseId: string | undefined;
}) {
  const [participants, setParticipants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        // Pastiin count materi akurat
        const [lessonsRes, assessmentsRes] = await Promise.all([
          supabase
            .from("lessons")
            .select("lesson_id, sub_id!inner(course_id)")
            .eq("sub_id.course_id", Number(courseId)),
          supabase
            .from("assessments")
            .select("assessment_id")
            .eq("course_id", Number(courseId)),
        ]);
        const total =
          (lessonsRes.data?.length || 0) +
          (assessmentsRes.data?.length || 0);
        setTotalItems(total);

        const { data } = await supabase
          .from("user_course_progress")
          .select(
            `*, users:user_id (name, email, phone_number)`,
          )
          .eq("course_id", Number(courseId));
        const { data: cProgress } = await supabase
          .from("user_content_progress")
          .select("user_id")
          .eq("course_id", Number(courseId))
          .eq("is_completed", true);

        const merged = data?.map((p: any) => {
          const done =
            cProgress?.filter((cp) => cp.user_id === p.user_id)
              .length || 0;
          return {
            ...p,
            real_progress:
              total > 0 ? Math.round((done / total) * 100) : 0,
          };
        });
        setParticipants(merged || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    if (courseId) loadData();
  }, [courseId]);

  if (loading)
    return (
      <p className="p-10 text-center italic font-bold">
        Analyzing Participants...
      </p>
    );

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="p-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Student Info
              </th>
              <th className="p-4 text-[10px] font-black uppercase tracking-widest text-center text-muted-foreground">
                Progress
              </th>
              <th className="p-4 text-[10px] font-black uppercase tracking-widest text-center text-muted-foreground">
                Quiz Avg
              </th>
              <th className="p-4 text-[10px] font-black uppercase tracking-widest text-center text-muted-foreground">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-bold">
            {participants.length > 0 ? (
              participants.map((p) => (
                <tr
                  key={p.user_id}
                  className="hover:bg-muted/20 transition-colors"
                >
                  <td className="p-4">
                    <div className="text-slate-800 uppercase leading-none">
                      {p.users?.name || "Anonymous Student"}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1 lowercase">
                      {p.users?.email}
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <span className="text-xs font-black">
                      {p.real_progress}%
                    </span>
                    <div className="w-20 h-1.5 bg-slate-100 rounded-full mx-auto mt-1 overflow-hidden border border-slate-200">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${p.real_progress}%` }}
                      />
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <span className="bg-amber-50 text-amber-600 px-2 py-1 rounded text-xs border border-amber-100">
                      {p.accumulated_quiz_score || 0}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <span
                      className={`text-[9px] px-3 py-1 rounded-full border ${p.is_completed ? "bg-emerald-50 text-emerald-600 border-emerald-200" : "bg-slate-50 text-slate-400 border-slate-200"}`}
                    >
                      {p.is_completed
                        ? "GRADUATED"
                        : "LEARNING"}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={4}
                  className="p-10 text-center text-muted-foreground italic"
                >
                  No students enrolled yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="p-3 bg-slate-50 text-[9px] text-muted-foreground flex items-center gap-2 border-t border-border">
        <TrendingUp className="w-3 h-3" /> Grading and tracking
        active.
      </div>
    </div>
  );
}