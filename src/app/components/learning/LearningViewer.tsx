import { useState, useEffect, useCallback } from"react";
import {
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  Lock,
  BookOpen,
  Eye,
} from"lucide-react";
import { Button } from"../Button";
import { supabase } from"/src/utils/supabase-client";
import { AssessmentDisplay } from"./AssessmentDisplay";
import { LessonContent } from"./LessonContent";
import { Alert } from"../ui/Alert";
import { AnimatePresence } from"motion/react";

interface LearningViewerProps {
  lesson: any;
  courseId: string;
  onNext: () => void;
  onPrev: () => void;
  onStartQuiz: (reviewMode?: boolean) => void;
  isAdmin?: boolean;
  isMentor?: boolean;
  isFirst: boolean;
  isLast: boolean;
  onProgressUpdate?: () => void;
}

export function LearningViewer({
  lesson,
  courseId,
  onNext,
  onPrev,
  onStartQuiz,
  isAdmin,
  isMentor,
  isFirst,
  isLast,
  onProgressUpdate,
}: LearningViewerProps) {
  const isReadOnly = isAdmin || isMentor;
  const [isCompleted, setIsCompleted] = useState(false);
  const [liveGrade, setLiveGrade] = useState<number | null>(
    null,
  );
  // 🔥 1. TAMBAH STATE hasPendingSubmission
  const [hasPendingSubmission, setHasPendingSubmission] =
    useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    msg: string;
    variant:"error" |"warning" |"success" |"info";
  } | null>(null);

  const isAssessment =
    lesson?.itemType ==="assessment" ||
    !!lesson?.assessment_id;

  // 🔥 2. TAMBAH CATEGORY CHECKS
  const category = lesson?.category?.toLowerCase() ||"";
  const isSubmissionType = category ==="submission";
  const isEssayType = category ==="essay";
  const isManualGraded = isSubmissionType || isEssayType;

  const currentGrade =
    liveGrade !== null ? liveGrade : lesson?.grade;

  // 🔥 3. UPDATE LOGIC isPassed, hasAttempted & canMarkDone
  const isPassed =
    isAssessment &&
    currentGrade !== null &&
    Number(currentGrade) >= (lesson?.min_score || 70);

  // Jadi:
  const hasAttempted =
    isAssessment &&
    (isManualGraded
      ? hasPendingSubmission || liveGrade !== null // essay/submission: ada pending ATAU sudah dinilai
      : liveGrade !== null); // multiple choice: harus ada nilai

  const canMarkDone = !isAssessment || hasAttempted;

  useEffect(() => {
    if (alertConfig) {
      const timer = setTimeout(
        () => setAlertConfig(null),
        5000,
      );
      return () => clearTimeout(timer);
    }
  }, [alertConfig]);

  useEffect(() => {
    async function syncStatus() {
      if (!lesson || isReadOnly) return;
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: prog } = await supabase
        .from("user_content_progress")
        .select("is_completed")
        .eq("user_id", user.id)
        .eq(
          isAssessment ?"assessment_id" :"lesson_id",
          isAssessment
            ? lesson.assessment_id
            : lesson.lesson_id,
        )
        .maybeSingle();

      setIsCompleted(prog?.is_completed || false);

      if (isAssessment) {
        if (isManualGraded) {
          // Cek submissions
          const { data: subm } = await supabase
            .from("submissions")
            .select("score, status")
            .eq("assessment_id", lesson.assessment_id)
            .eq("user_id", user.id)
            .maybeSingle();

          // Cek essay_answers juga (untuk category essay)
          const { data: essayRows } = isEssayType
            ? await supabase
                .from("essay_answers")
                .select("status, score")
                .eq("assessment_id", lesson.assessment_id)
                .eq("user_id", user.id)
            : { data: null };

          const hasAnySubmission =
            !!subm || (essayRows && essayRows.length > 0);
          const isPending =
            subm?.status ==="pending" ||
            (essayRows?.length > 0 &&
              essayRows.some(
                (r: any) => r.status ==="pending",
              ));

          // hasPendingSubmission = ada data DAN masih pending
          setHasPendingSubmission(
            !!hasAnySubmission && !!isPending,
          );

          // Set grade: null kalau pending, hitung kalau sudah dinilai
          if (hasAnySubmission && !isPending) {
            if (subm?.score != null) {
              setLiveGrade(subm.score);
            } else if (essayRows && essayRows.length > 0) {
              const total = essayRows.reduce(
                (sum: number, r: any) => sum + (r.score || 0),
                0,
              );
              setLiveGrade(total);
            } else {
              setLiveGrade(null);
            }
          } else {
            setLiveGrade(null);
          }
        } else {
          // Multiple choice — quiz_attempts
          const { data: quiz } = await supabase
            .from("quiz_attempts")
            .select("score")
            .eq("assessment_id", lesson.assessment_id)
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          setHasPendingSubmission(false);
          setLiveGrade(quiz?.score ?? null);
        }
      } else {
        setLiveGrade(null);
        setHasPendingSubmission(false);
      }
    }
    syncStatus();
  }, [
    lesson,
    isAssessment,
    isReadOnly,
    isManualGraded,
    isEssayType,
  ]);

  // 🔥 5. UPDATE handleToggleComplete Alert Message
  const handleToggleComplete = async () => {
    if (isAssessment && !canMarkDone) {
      setAlertConfig({
        msg: isManualGraded
          ?"Submit your work first before marking as done!"
          :"Complete the quiz first!",
        variant:"warning",
      });
      return;
    }

    if (isReadOnly) return;
    const currentId = isAssessment
      ? lesson.assessment_id
      : lesson.lesson_id;
    const newStatus = !isCompleted;

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("User not found");

      const { error } = await supabase
        .from("user_content_progress")
        .upsert(
          {
            user_id: user.id,
            course_id: Number(courseId),
            lesson_id: isAssessment ? null : Number(currentId),
            assessment_id: isAssessment
              ? Number(currentId)
              : null,
            is_completed: newStatus,
            completed_at: newStatus
              ? new Date().toISOString()
              : null,
          },
          {
            onConflict: isAssessment
              ?"user_id,assessment_id"
              :"user_id,lesson_id",
          },
        );

      if (error) throw error;
      setIsCompleted(newStatus);
      if (onProgressUpdate) onProgressUpdate();
    } catch (err) {
      console.error("❌ Save error:", err);
    }
  };

  const handleSafeNext = () => {
    if (!isReadOnly && !isCompleted) {
      setAlertConfig({
        msg:"Mark this as done first!",
        variant:"warning",
      });
      return;
    }
    onNext();
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return"";
    if (url.includes("watch?v="))
      return url.replace("watch?v=","embed/");
    if (url.includes("youtu.be/"))
      return `https://www.youtube.com/embed/${url.split("/").pop()}`;
    return url;
  };

  if (!lesson) return null;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-6 h-[750px] flex flex-col animate-in fade-in duration-500 relative">
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[999] w-full max-w-md px-4 pointer-events-none">
        <AnimatePresence mode="wait">
          {alertConfig && (
            <div className="pointer-events-auto shadow-2xl">
              <Alert
                variant={alertConfig.variant}
                onClose={() => setAlertConfig(null)}
              >
                {alertConfig.msg}
              </Alert>
            </div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex justify-between items-start shrink-0 text-left">
        <div className="space-y-1">
          <p className="text-[10px] font-semibold text-emerald-600 tracking-widest">
            {lesson.sub_title}
          </p>
          <h2 className="text-2xl font-semibold text-slate-800 tracking-tight">
            {lesson.title}
          </h2>
        </div>

        {/* 🔥 6. GANTI SELURUH BAGIAN BUTTON */}
        <Button
          variant="outline"
          size="sm"
          // Tetap disable kalau assessment belum dikerjakan
          disabled={!isReadOnly && isAssessment && !canMarkDone}
          onClick={handleToggleComplete}
          className={`gap-2 border-2 !rounded-xl transition-all ${
            isReadOnly
              ?"!opacity-50 cursor-default"
              : isCompleted
                ?"!bg-[#094F40] !border-[#094F40] !text-white shadow-lg shadow-emerald-900/20" // 🔥 IJO PRIMARY pas DONE
                : isAssessment && !canMarkDone
                  ?"!bg-slate-100 !text-slate-400 !border-slate-200" // Abu-abu kalau beneran belum bisa diklik
                  :"!bg-transparent !border-[#094F40] !text-[#094F40] hover:!bg-[#094F40]/5" // 🔥 STANDAR IJO buat yang belum diklik
          }`}
        >
          <CheckCircle
            className={`w-4 h-4 ${isCompleted ?"animate-in zoom-in" :""}`}
          />
          <span className="font-semibold text-[10px]">
            {isReadOnly
              ?"Preview"
              : isAssessment && !canMarkDone
                ?"Complete First"
                : isCompleted
                  ?"Done"
                  :"Mark as Done"}
          </span>
        </Button>
      </div>

      <div className="w-full bg-slate-50 rounded-xl border border-slate-200 flex-1 overflow-y-auto min-h-0">
        {isAssessment ? (
          <AssessmentDisplay
            lesson={{ ...lesson, grade: currentGrade }}
            isReadOnly={isReadOnly}
            onStartQuiz={onStartQuiz}
            handleToggleComplete={handleToggleComplete}
            onProgressUpdate={onProgressUpdate}
          />
        ) : (
          <LessonContent
            contentType={String(
              lesson.content_type ||"",
            ).toLowerCase()}
            contentUrl={lesson.content_url}
            contentText={lesson.content_text}
            getEmbedUrl={getEmbedUrl}
          />
        )}
      </div>

      <div className="mt-6 flex justify-between shrink-0">
        <Button
          variant="ghost"
          onClick={onPrev}
          disabled={isFirst}
          className="text-slate-500 font-semibold hover:bg-slate-100"
        >
          <ChevronLeft className="w-5 h-5" /> Previous
        </Button>
        <Button
          onClick={handleSafeNext}
          className={`px-12 py-4 text-lg font-semibold rounded-2xl gap-2 bg-amber-500 hover:bg-amber-600 text-white shadow-lg transition-all ${
            !isReadOnly && !isCompleted
              ?"opacity-50 grayscale cursor-not-allowed"
              :"active:scale-95"
          }`}
        >
          {isLast ?"Finish Course" :"Next Topic"}{""}
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}