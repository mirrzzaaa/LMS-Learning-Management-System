import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import { Award, AlertCircle, ChevronLeft } from "lucide-react";
import { motion } from "motion/react";
import { CertificateView } from "../../components/learning/CertificateView";
import { Button } from "../../components/Button";

export default function StudentCertification() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (!sessionId) return navigate("/login");
    if (courseId) fetchData();
  }, [courseId, navigate]);

  async function fetchData() {
    try {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return navigate("/login");

      // ── 1. Course + mentor ─────────────────────────────────────────
      const { data: courseData } = await supabase
        .from("courses")
        .select(`*, mentor:mentor_id(name)`)
        .eq("course_id", courseId)
        .single();

      // ── 2. Semua lesson yang masuk ke kursus ini ───────────────────
      const { data: lessonsData } = await supabase
        .from("lessons")
        .select("lesson_id, sub_modules(course_id)");

      const courseLessons = (lessonsData || []).filter(
        (l: any) =>
          l.sub_modules?.course_id === Number(courseId),
      );

      // ── 3. Semua assessment kursus ini (lengkap dengan tipe) ───────
      const { data: assessmentsData } = await supabase
        .from("assessments")
        .select(
          "assessment_id, course_id, min_score, category, type",
        )
        .eq("course_id", courseId);

      const courseAssessments = assessmentsData || [];
      const assessmentIds = courseAssessments.map(
        (a: any) => a.assessment_id,
      );

      // ── 4. Konten yang sudah diselesaikan user ─────────────────────
      const { data: contentProgressData } = await supabase
        .from("user_content_progress")
        .select("lesson_id, assessment_id")
        .eq("user_id", user.id)
        .eq("course_id", courseId)
        .eq("is_completed", true);

      const completedCount = (contentProgressData || []).length;
      const totalItems =
        courseLessons.length + courseAssessments.length;

      // ── 5. Skor quiz (MCQ) ─────────────────────────────────────────
      const { data: quizAttemptsData } =
        assessmentIds.length > 0
          ? await supabase
              .from("quiz_attempts")
              .select("assessment_id, score, is_passed")
              .eq("user_id", user.id)
              .in("assessment_id", assessmentIds)
          : { data: [] };

      // ── 6. Skor submission (final project) ────────────────────────
      const { data: submissionsData } =
        assessmentIds.length > 0
          ? await supabase
              .from("submissions")
              .select("assessment_id, score, status")
              .eq("user_id", user.id)
              .in("assessment_id", assessmentIds)
          : { data: [] };

      // ── 7. Skor essay ──────────────────────────────────────────────
      const { data: essayAnswersData } =
        assessmentIds.length > 0
          ? await supabase
              .from("essay_answers")
              .select(
                "assessment_id, score, status, created_at",
              )
              .eq("user_id", user.id)
              .in("assessment_id", assessmentIds)
          : { data: [] };

      // ── 8. Validasi per-assessment (logika sama dengan CourseDetail) ─
      let allGradedAndPassed = courseAssessments.length > 0;
      const weightedScores: {
        score: number;
        isFinalProject: boolean;
      }[] = [];

      for (const a of courseAssessments) {
        const aid = Number(a.assessment_id);
        const minScore: number = a.min_score ?? 70;

        const isFP =
          a.category?.toLowerCase() === "final_project" ||
          a.type?.toLowerCase() === "final_project" ||
          a.category?.toLowerCase() === "submission" ||
          a.type?.toLowerCase() === "submission";

        const isEssay =
          a.category?.toLowerCase() === "essay" ||
          a.type?.toLowerCase() === "essay";

        let graded = false;
        let passed = false;
        let score: number | null = null;

        if (isFP) {
          const gradedSub = (submissionsData || []).find(
            (s: any) =>
              s.assessment_id === aid && s.status === "graded",
          );
          if (gradedSub) {
            graded = true;
            score = gradedSub.score;
            passed = score !== null && score >= minScore;
          }
        } else if (isEssay) {
          const answers = (essayAnswersData || []).filter(
            (r: any) => r.assessment_id === aid,
          );
          if (answers.length > 0) {
            const sorted = [...answers].sort(
              (x, y) =>
                new Date(y.created_at).getTime() -
                new Date(x.created_at).getTime(),
            );
            const latestTime = new Date(
              sorted[0].created_at,
            ).getTime();
            const latestRows = sorted.filter(
              (r) =>
                latestTime - new Date(r.created_at).getTime() <
                60_000,
            );
            const allRowsGraded = latestRows.every(
              (r) => r.status === "graded",
            );
            if (allRowsGraded) {
              graded = true;
              score = latestRows.reduce(
                (sum, r) => sum + (r.score || 0),
                0,
              );
              passed = score >= minScore;
            }
          }
        } else {
          // MCQ — auto-scored, cukup ada attempt
          const attempts = (quizAttemptsData || []).filter(
            (q: any) => q.assessment_id === aid,
          );
          if (attempts.length > 0) {
            graded = true;
            const best = attempts.reduce((b: any, c: any) =>
              (c.score ?? 0) > (b.score ?? 0) ? c : b,
            );
            score = best.score;
            passed = score !== null && score >= minScore;
          }
        }

        if (!graded || !passed) {
          allGradedAndPassed = false;
        }

        if (graded && passed && score !== null) {
          weightedScores.push({ score, isFinalProject: isFP });
        }
      }

      // ── 9. Cek eligibility keseluruhan ────────────────────────────
      const allContentDone =
        completedCount === totalItems && totalItems > 0;

      const isEligible = allContentDone && allGradedAndPassed;

      if (!isEligible) {
        return navigate(`/student/course/${courseId}`);
      }

      // ── 10. Hitung final grade (weighted: final project bobotnya 2x) ─
      let finalGrade = 100;
      if (weightedScores.length > 0) {
        const totalWeight = weightedScores.reduce(
          (sum, s) => sum + (s.isFinalProject ? 2 : 1),
          0,
        );
        const weightedSum = weightedScores.reduce(
          (sum, s) =>
            sum + s.score * (s.isFinalProject ? 2 : 1),
          0,
        );
        finalGrade = Math.round(weightedSum / totalWeight);
      }

      // ── 11. Tanggal penyelesaian ───────────────────────────────────
      const { data: progressData } = await supabase
        .from("user_course_progress")
        .select("completed_at, accumulated_quiz_score")
        .eq("course_id", courseId)
        .eq("user_id", user.id)
        .maybeSingle();

      const completionDate = progressData?.completed_at
        ? new Date(progressData.completed_at)
        : new Date();

      const formattedDate = completionDate.toLocaleDateString(
        "id-ID",
        { day: "numeric", month: "long", year: "numeric" },
      );

      setData({
        course: courseData,
        user_name:
          user?.user_metadata?.name ||
          user?.email?.split("@")[0],
        mentor_name:
          courseData?.mentor?.name || "Nortis AI Expert",
        date: formattedDate,
        completion_date: formattedDate,
        raw_completion_date: formattedDate,
        score: finalGrade,
      });
    } catch (err) {
      console.error("❌ Error fetching cert data:", err);
      navigate("/student/mycourse");
    } finally {
      setLoading(false);
    }
  }

  if (loading)
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <motion.div
          animate={{ y: [0, -20, 0] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
        >
          <Award className="w-16 h-16 text-primary mb-4" />
        </motion.div>
        <p className="font-semibold text-primary tracking-[0.2em] animate-pulse">
          VERIFYING YOUR ACHIEVEMENT...
        </p>
      </div>
    );

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-10 text-left">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="mb-6"
      >
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="group gap-2 font-semibold text-[10px] tracking-[0.2em] hover:bg-primary/5 transition-all"
        >
          <ChevronLeft
            size={16}
            className="transition-transform group-hover:-translate-x-1"
          />
          Back
        </Button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-4 p-6 md:p-12 bg-gradient-to-b from-primary/5 to-transparent rounded-[2rem] md:rounded-[4rem] border-2 border-dashed border-primary/20 shadow-2xl shadow-primary/5"
      >
        <div className="text-center mb-10">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 20,
            }}
            className="inline-block p-5 bg-primary/10 rounded-3xl mb-6 text-primary shadow-xl shadow-primary/10"
          >
            <Award className="w-16 h-16" />
          </motion.div>
          <h2 className="text-4xl md:text-6xl font-semibold text-primary tracking-tighter mb-4">
            Congratulations!
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
            You've officially mastered this path with
            excellence. <br />
            Your dedication has been verified by the Nortis AI
            Team.
          </p>
        </div>

        <CertificateView
          studentName={data?.user_name}
          courseTitle={data?.course?.title}
          mentorName={data?.mentor_name}
          date={data?.completion_date}
          completionDate={data?.raw_completion_date}
        />

        <div className="mt-12 flex items-center justify-center gap-2 text-[10px] font-semibold text-primary/40 tracking-[0.2em]">
          <AlertCircle className="w-4 h-4" /> Official digital
          record by Nortis AI Academy
        </div>
      </motion.div>
    </div>
  );
}