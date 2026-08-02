import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import {
  publicApiCall,
  supabase,
} from "/src/utils/supabase-client"; // 🔥 Import supabase
import { LearningViewer } from "../../components/learning/LearningViewer";
import { McqQuizInterface } from "../../components/McqQuizInterface";
import { EssayQuizInterface } from "../../components/EssayQuizInterface"; // 🔥 Import Essay Interface
import { ChevronLeft } from "lucide-react";
import { useManagementCourseDetail } from "../../hooks/useManagementCourseDetail";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";

export default function MentorLearningPage() {
  const { courseId, type, contentId } = useParams();
  const navigate = useNavigate();

  const { course, loading: courseLoading } =
    useManagementCourseDetail(courseId);

  const [activeData, setActiveData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"materi" | "kuis">(
    "materi",
  );

  const flatStructure =
    course?.structure?.flatMap((mod: any) => mod.allItems) ||
    [];

  useEffect(() => {
    async function loadActiveDetail() {
      if (!courseId || !contentId || !course) return;
      setLoading(true);
      try {
        const endpoint =
          type === "lesson"
            ? `/admin/lessons/${contentId}`
            : `/admin/assessments/${contentId}/details`;

        const contentRes = await publicApiCall(endpoint);
        const rawContent = contentRes.data || contentRes;

        // 🔥 FIX: Logic Pemanggil Soal (PG atau Essay)
        let questionsData = [];
        if (type === "assessment") {
          const category = rawContent.category?.toLowerCase();
          if (category === "essay") {
            const { data: essaySoal } = await supabase
              .from("essay_questions")
              .select("*")
              .eq("assessment_id", contentId)
              .order("order_index", { ascending: true });
            questionsData = essaySoal || [];
          } else {
            questionsData =
              rawContent.questions ||
              rawContent.assessment_questions ||
              [];
          }
        }

        const currentSubId =
          rawContent.sub_id || rawContent.assessments?.sub_id;
        const subTitle = course.structure?.find(
          (s: any) => s.sub_id === currentSubId,
        )?.sub_title;

        setActiveData({
          ...rawContent,
          sub_title: subTitle,
          questions: questionsData, // 🔥 Data soal lurus masuk ke sini
        });

        setViewMode("materi");
      } catch (err) {
        console.error(
          "❌ Gagal load detail materi mentor:",
          err,
        );
      } finally {
        setLoading(false);
      }
    }
    loadActiveDetail();
  }, [courseId, type, contentId, course]);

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
      navigate(
        `/mentor/courses/${courseId}/learn/${item.itemType}/${id}`,
      );
    }
  };

  if (courseLoading || loading) {
    return <LoadingSpinner fullScreen text="loading..." />;
  }

  return (
    <div className="p-6 lg:p-8 space-y-6 flex flex-col min-h-screen">
      <header className="bg-card border border-border p-4 flex justify-between items-center shadow-sm rounded-2xl">
        <div className="flex items-center gap-4 text-left">
          <button
            onClick={() =>
              navigate(`/mentor/courses/${courseId}`)
            }
            className="hover:bg-muted p-2 rounded-xl transition-colors text-muted-foreground"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex flex-col -space-y-0.5">
            <h1 className="text-lg font-semibold tracking-tight">
              Mentor Review
            </h1>
            <p className="text-[10px] text-muted-foreground font-semiboldtracking-widest">
              Course Content Preview
            </p>
          </div>
        </div>
        <div className="bg-emerald-50 text-emerald-600 px-4 py-1.5 rounded-full text-[10px] font-semibold tracking-wider border border-emerald-100">
          Materi {currentIndex + 1} of {flatStructure.length}
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-5xl mx-auto">
          {viewMode === "materi" ? (
            <LearningViewer
              isAdmin={false}
              isMentor={true}
              lesson={activeData}
              courseId={courseId || ""}
              onNext={() => handleNav("next")}
              onPrev={() => handleNav("prev")}
              onStartQuiz={() => setViewMode("kuis")}
              isFirst={isFirst}
              isLast={isLast}
            />
          ) : (
            /* 🔥 TAMPILAN DINAMIS KUIS UNTUK MENTOR */
            <>
              {activeData?.category?.toLowerCase() ===
              "essay" ? (
                <EssayQuizInterface
                  questions={activeData?.questions || []}
                  isAdmin={false}
                  isMentor={true}
                  onBack={() => setViewMode("materi")}
                  onSubmit={() => setViewMode("materi")}
                />
              ) : (
                <McqQuizInterface
                  questions={activeData?.questions || []}
                  isAdmin={false}
                  isMentor={true}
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