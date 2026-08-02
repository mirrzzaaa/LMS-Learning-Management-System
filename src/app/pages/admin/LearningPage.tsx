import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { supabase } from "../../../utils/supabase-client";
import { LearningViewer } from "../../components/learning/LearningViewer";
import { McqQuizInterface } from "../../components/McqQuizInterface";
import { EssayQuizInterface } from "../../components/EssayQuizInterface";
import { ChevronLeft } from "lucide-react";
import { useManagementCourseDetail } from "../../hooks/useManagementCourseDetail";

export default function LearningPage() {
  const { courseId, type, contentId } = useParams();
  const navigate = useNavigate();

  // ✅ PAKAI HOOK YANG SAMA DENGAN STUDENT — sumber data identik, urutan pasti sama
  const { course, loading: courseLoading } =
    useManagementCourseDetail(courseId);

  const [activeData, setActiveData] = useState<any>(null);
  const [loadingContent, setLoadingContent] = useState(true);
  const [viewMode, setViewMode] = useState<"materi" | "kuis">(
    "materi",
  );

  const role = "admin";

  // ✅ Flat list dari allItems — identik dengan cara student
  const flatStructure =
    course?.structure?.flatMap((mod: any) =>
      (mod.allItems || []).map((item: any) => ({
        ...item,
        sub_title: mod.sub_title,
      })),
    ) ?? [];

  // ✅ Load detail konten aktif + soal setiap URL berubah
  useEffect(() => {
    async function loadContentDetail() {
      if (!contentId || !type) return;
      setLoadingContent(true);
      setViewMode("materi");

      try {
        // Ambil detail lesson atau assessment
        let rawContent: any = null;

        if (type === "lesson") {
          const { data } = await supabase
            .from("lessons")
            .select("*")
            .eq("lesson_id", contentId)
            .single();
          rawContent = data;
        } else {
          const { data } = await supabase
            .from("assessments")
            .select("*")
            .eq("assessment_id", contentId)
            .single();
          rawContent = data;
        }

        if (!rawContent) return;

        // Ambil soal kalau assessment
        let fetchedQuestions: any[] = [];
        if (type === "assessment") {
          const cat = rawContent.category?.toLowerCase();
          if (cat === "essay") {
            const { data: essayData } = await supabase
              .from("essay_questions")
              .select("*")
              .eq("assessment_id", contentId)
              .order("order_index", { ascending: true });
            fetchedQuestions = essayData || [];
          } else {
            const { data: mcqData } = await supabase
              .from("questions")
              .select("*")
              .eq("assessment_id", contentId);
            fetchedQuestions = mcqData || [];
          }
        }

        // Ambil sub_title dari flatStructure (sudah ada sub_title di sana)
        const matchedItem = flatStructure.find(
          (item) =>
            String(item.lesson_id || item.assessment_id) ===
            String(contentId),
        );

        setActiveData({
          ...rawContent,
          questions: fetchedQuestions,
          sub_title: matchedItem?.sub_title,
          itemType: type,
        });
      } catch (err) {
        console.error("❌ Gagal load detail konten:", err);
      } finally {
        setLoadingContent(false);
      }
    }

    // Tunggu flatStructure siap dulu sebelum load detail
    if (flatStructure.length > 0) {
      loadContentDetail();
    }
  }, [contentId, type, flatStructure.length]);

  const currentIndex = flatStructure.findIndex(
    (item) =>
      String(item.lesson_id || item.assessment_id) ===
        String(contentId) && item.itemType === type,
  );

  const isFirst = currentIndex === 0;
  const isLast = currentIndex === flatStructure.length - 1;

  const handleNav = (direction: "next" | "prev") => {
    const newIdx =
      direction === "next"
        ? currentIndex + 1
        : currentIndex - 1;
    if (newIdx >= 0 && newIdx < flatStructure.length) {
      const item = flatStructure[newIdx];
      const id = item.lesson_id || item.assessment_id;
      const targetType = item.itemType;
      navigate(
        `/admin/courses/${courseId}/learn/${targetType}/${id}`,
      );
    }
  };

  if (courseLoading || loadingContent)
    return (
      <div className="p-20 text-center animate-pulse text-primary font-bold">
        Loading...
      </div>
    );

  return (
    <div className="p-6 lg:p-8 space-y-6 flex flex-col min-h-screen">
      <header className="bg-card border border-border p-4 flex justify-between items-center shadow-sm rounded-2xl">
        <div className="flex items-center gap-4">
          <button
            onClick={() =>
              navigate(`/admin/courses/${courseId}`)
            }
            className="hover:bg-muted p-2 rounded-xl transition-colors text-muted-foreground"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex flex-col -space-y-0.5">
            <h1 className="text-lg font-bold leading-tight">
              Learning Mode
            </h1>
            <p className="text-[10px] text-muted-foreground italic leading-none">
              Reviewing as Admin
            </p>
          </div>
        </div>
        <div className="bg-primary/10 text-primary px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
          Materi {currentIndex + 1} of {flatStructure.length}
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-5xl mx-auto">
          {viewMode === "materi" ? (
            <LearningViewer
              isAdmin={role === "admin"}
              isMentor={role === "mentor"}
              lesson={activeData}
              courseId={courseId || ""}
              onNext={() => handleNav("next")}
              onPrev={() => handleNav("prev")}
              onStartQuiz={() => setViewMode("kuis")}
              isFirst={isFirst}
              isLast={isLast}
            />
          ) : (
            <>
              {activeData?.category?.toLowerCase() ===
              "essay" ? (
                <EssayQuizInterface
                  questions={activeData?.questions || []}
                  isAdmin={role === "admin"}
                  isMentor={role === "mentor"}
                  onBack={() => setViewMode("materi")}
                  onSubmit={() => setViewMode("materi")}
                />
              ) : (
                <McqQuizInterface
                  questions={activeData?.questions || []}
                  isAdmin={role === "admin"}
                  isMentor={role === "mentor"}
                  onBack={() => setViewMode("materi")}
                  onSubmit={() => setViewMode("materi")}
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}