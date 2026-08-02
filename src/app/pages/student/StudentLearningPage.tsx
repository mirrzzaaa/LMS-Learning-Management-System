import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import { LearningViewer } from "../../components/learning/LearningViewer";
import {
  ChevronLeft,
  Menu,
  PlayCircle,
  FileText,
  CheckCircle2,
  Lock,
  Target,
} from "lucide-react";
import { Button } from "../../components/Button";
import { useManagementCourseDetail } from "../../hooks/useManagementCourseDetail";

export default function StudentLearningPage() {
  const { courseId, type, contentId } = useParams();
  const navigate = useNavigate();

  // 🔥 HOOK SAKTI: Handle structure & allContents
  const {
    course,
    loading: courseLoading,
    refresh,
  } = useManagementCourseDetail(courseId);

  const [content, setContent] = useState<any>(null);
  const [completedIds, setCompletedIds] = useState<number[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [showSidebar, setShowSidebar] = useState(true);

  // Buat Flat List untuk navigasi Next/Prev
  const allContentsFlat =
    course?.structure?.flatMap((mod: any) => mod.allItems) ||
    [];

  // 🔥 SYNC CONTENT: Cari detail konten yang sedang aktif berdasarkan URL
  useEffect(() => {
    if (allContentsFlat.length > 0 && contentId) {
      const activeContent = allContentsFlat.find(
        (item: any) =>
          String(item.lesson_id || item.assessment_id) ===
          String(contentId),
      );
      setContent(activeContent);
    }
  }, [contentId, allContentsFlat]);

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (!sessionId) {
      navigate("/login");
      return;
    }
    fetchStudentProgress();

    // 🔥 Realtime subscription
    const channel = supabase
      .channel(`progress-${courseId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_content_progress",
          filter: `course_id=eq.${courseId}`,
        },
        () => fetchStudentProgress(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [courseId]);

  async function fetchStudentProgress() {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: enrollment } = await supabase
        .from("user_course_progress")
        .select("progress_id")
        .eq("user_id", user.id)
        .eq("course_id", courseId)
        .maybeSingle();

      if (!enrollment) {
        navigate(`/student/course-summary/${courseId}`);
        return;
      }

      const { data: progressData } = await supabase
        .from("user_content_progress")
        .select("lesson_id, assessment_id")
        .eq("user_id", user.id)
        .eq("course_id", courseId)
        .eq("is_completed", true);

      const doneIds = [
        ...(progressData
          ?.map((p) => p.lesson_id)
          .filter(Boolean) || []),
        ...(progressData
          ?.map((p) => p.assessment_id)
          .filter(Boolean) || []),
      ];
      setCompletedIds(doneIds);
    } catch (err) {
      console.error("❌ Error loading progress:", err);
    } finally {
      setLoading(false);
    }
  }

  const isItemDone = (id: number | string) =>
    completedIds.includes(Number(id));

  const handleNext = () => {
    const idx = allContentsFlat.findIndex(
      (item: any) =>
        String(item.lesson_id || item.assessment_id) ===
        String(contentId),
    );

    if (idx < allContentsFlat.length - 1) {
      const next = allContentsFlat[idx + 1];
      navigate(
        `/student/course/${courseId}/learn/${next.itemType}/${next.lesson_id || next.assessment_id}`,
      );
    } else {
      navigate(`/student/course/${courseId}`);
    }
  };

  const handlePrev = () => {
    const idx = allContentsFlat.findIndex(
      (item: any) =>
        String(item.lesson_id || item.assessment_id) ===
        String(contentId),
    );
    if (idx > 0) {
      const prev = allContentsFlat[idx - 1];
      navigate(
        `/student/course/${courseId}/learn/${prev.itemType}/${prev.lesson_id || prev.assessment_id}`,
      );
    }
  };

  if (courseLoading || loading)
    return (
      <div className="flex h-screen items-center justify-center animate-pulse text-primary font-semibold">
        Syncing classroom...
      </div>
    );

  const currentIndex = allContentsFlat.findIndex(
    (item: any) =>
      String(item.lesson_id || item.assessment_id) ===
      String(contentId),
  );

  return (
    <div className="flex flex-col h-screen bg-white overflow-hidden">
      {/* HEADER */}
      <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-30 shrink-0">
        <div className="flex items-center gap-4 text-left">
          <button
            onClick={() =>
              navigate(`/student/course/${courseId}`)
            }
            className="hover:bg-slate-100 p-2 rounded-xl text-slate-400 transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-lg font-semibold tracking-tight leading-none text-slate-800">
              {course?.title}
            </h1>
            <p className="text-[10px] text-primary font-semibold mt-1 tracking-widest">
              Currently studying:{" "}
              {content?.title || "Selecting topic..."}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowSidebar(!showSidebar)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-[10px] tracking-wider transition-all border ${
            showSidebar
              ? "bg-slate-100 text-slate-600 border-slate-200"
              : "bg-primary text-white border-primary shadow-lg shadow-primary/20"
          }`}
        >
          <Menu className="w-4 h-4" />{" "}
          {showSidebar ? "Hide Menu" : "Show Menu"}
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR CURRICULUM */}
        <aside
          className={`bg-white border-r border-slate-200 transition-all duration-300 flex flex-col overflow-hidden shrink-0 ${
            showSidebar ? "w-[350px]" : "w-0 border-none"
          }`}
        >
          <div className="p-5 border-b border-slate-50 shrink-0 text-left">
            <p className="text-[10px] font-semibold text-slate-400 tracking-widest">
              Course Curriculum
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 relative custom-scrollbar">
            {/* 🔥 GARIS DIHAPUS: Supaya gak balapan sama jumlah konten */}

            <div className="space-y-10 relative z-10 text-left">
              {course?.structure?.map((module: any) => (
                <div key={module.sub_id} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center shrink-0 border-[4px] border-white shadow-sm text-white font-semibold text-[10px] z-20">
                      {module.order_index}
                    </div>
                    <h3 className="text-[10px] font-semibold text-slate-800 tracking-wider leading-tight">
                      {module.sub_title}
                    </h3>
                  </div>

                  {/* Container items pake border-l biar garisnya "Responsive" otomatis ngikutin tinggi list */}
                  <div className="space-y-2 ml-[17px] pl-5 border-l-2 border-slate-100">
                    {module.allItems?.map(
                      (item: any, idx: number) => {
                        const itemId =
                          item.itemType === "lesson"
                            ? item.lesson_id
                            : item.assessment_id;
                        const isActive =
                          String(itemId) ===
                            String(contentId) &&
                          item.itemType === type;
                        const isDone = isItemDone(itemId);

                        // Logic Lock Global
                        const allContentsFlat =
                          course?.structure?.flatMap(
                            (m: any) => m.allItems,
                          ) || [];
                        const currentGlobalIdx =
                          allContentsFlat.findIndex(
                            (content: any) =>
                              (content.lesson_id ||
                                content.assessment_id) ===
                              itemId,
                          );
                        const prevItem =
                          currentGlobalIdx > 0
                            ? allContentsFlat[
                                currentGlobalIdx - 1
                              ]
                            : null;
                        const isFirstItemInCourse =
                          currentGlobalIdx === 0;
                        const isPrevDone = prevItem
                          ? isItemDone(
                              prevItem.lesson_id ||
                                prevItem.assessment_id,
                            )
                          : true;
                        const isLocked =
                          !isFirstItemInCourse && !isPrevDone;

                        return (
                          <div
                            key={`${item.itemType}-${itemId}`}
                            className={`flex items-center gap-3 relative -left-[29px] ${isLocked ? "opacity-50" : ""}`}
                          >
                            {/* BULATAN TRACKING: Circle Primary */}
                            <div className="w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all bg-white border-slate-200 z-20">
                              {isLocked ? (
                                <Lock className="w-2 h-2 text-slate-400" />
                              ) : isDone ? (
                                <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                              ) : isActive ? (
                                <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                              ) : null}
                            </div>

                            <button
                              disabled={isLocked}
                              onClick={() =>
                                !isLocked &&
                                navigate(
                                  `/student/course/${courseId}/learn/${item.itemType}/${itemId}`,
                                )
                              }
                              className={`flex-1 p-3 rounded-xl border transition-all text-left ${
                                isActive
                                  ? "bg-primary/5 border-primary/20 shadow-sm"
                                  : isLocked
                                    ? "border-transparent cursor-not-allowed"
                                    : "border-transparent hover:bg-slate-50"
                              }`}
                            >
                              <p
                                className={`text-[11px] font-semibold leading-tight ${isActive ? "text-primary" : isLocked ? "text-slate-500" : "text-slate-700"}`}
                              >
                                {item.title}
                              </p>
                              <span className="text-[8px] font-semibold text-slate-400 flex items-center gap-1 mt-1">
                                {item.itemType === "lesson" ? (
                                  item.content_type ===
                                  "video" ? (
                                    <PlayCircle size={10} />
                                  ) : (
                                    <FileText size={10} />
                                  )
                                ) : (
                                  <Target size={10} />
                                )}
                                {isLocked
                                  ? "Locked"
                                  : item.content_type ||
                                    item.category ||
                                    "Task"}
                              </span>
                            </button>
                          </div>
                        );
                      },
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* MAIN VIEWER AREA */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-slate-50 flex flex-col items-center justify-start py-10 scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <div className="w-full max-w-5xl px-6">
            <LearningViewer
              lesson={content}
              courseId={courseId || ""}
              onNext={handleNext}
              onPrev={handlePrev}
              onStartQuiz={(reviewMode) =>
                navigate(
                  `/student/assessment/${contentId}${reviewMode ? "?review=true" : ""}`,
                )
              }
              isFirst={currentIndex === 0}
              isLast={
                currentIndex === allContentsFlat.length - 1
              }
              onProgressUpdate={fetchStudentProgress}
            />
          </div>
        </main>
      </div>
    </div>
  );
}