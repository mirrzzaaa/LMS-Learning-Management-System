import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import { McqQuizInterface } from "../../components/McqQuizInterface";
import { EssayQuizInterface } from "../../components/EssayQuizInterface";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { PageHeader } from "../../components/ui/PageHeader";
import { FileCheck } from "lucide-react";

export default function Assessment() {
  const { courseId } = useParams(); // assessment_id from URL
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [previousAnswers, setPreviousAnswers] = useState<
    Record<string, string>
  >({});
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [previousScores, setPreviousScores] = useState<
    Record<string, number>
  >({});
  const [error, setError] = useState("");
  const [category, setCategory] = useState("");
  const [actualCourseId, setActualCourseId] =
    useState<any>(null);

  useEffect(() => {
    if (courseId) {
      loadAssessmentData();
      checkUserRole();
    }
  }, [courseId]);

  async function checkUserRole() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const role = user?.user_metadata?.role;
    if (role === "admin" || role === "mentor") {
      setIsAdminMode(true);
    }
  }

  async function loadAssessmentData() {
    try {
      setLoading(true);
      setError("");
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: assessment, error: aError } = await supabase
        .from("assessments")
        .select("category, course_id")
        .eq("assessment_id", courseId)
        .single();

      if (aError) throw aError;

      const currentCategory =
        assessment?.category?.toLowerCase();
      setCategory(currentCategory);
      setActualCourseId(assessment?.course_id);

      let qData, qError;
      if (currentCategory === "essay") {
        ({ data: qData, error: qError } = await supabase
          .from("essay_questions")
          .select("*")
          .eq("assessment_id", courseId)
          .order("order_index", { ascending: true }));
      } else {
        ({ data: qData, error: qError } = await supabase
          .from("questions")
          .select("*")
          .eq("assessment_id", courseId));
      }

      if (qError) throw qError;
      setQuestions(qData || []);

      if (user) {
        if (currentCategory === "essay") {
          // 🔥 PERBAIKAN DI SINI: Ambil status dan score juga
          const { data: ansData } = await supabase
            .from("essay_answers")
            .select("essay_ques_id, answer_content, score") // <-- Tambah score
            .eq("assessment_id", courseId)
            .eq("user_id", user.id);

          if (ansData && ansData.length > 0) {
            const mapAnswers: any = {};
            const mapScores: any = {}; // 🔥 Buat map score

            ansData.forEach((a) => {
              const idStr = a.essay_ques_id.toString();
              mapAnswers[idStr] = a.answer_content;
              mapScores[idStr] = a.score; // 🔥 Simpan score per soal
            });

            setPreviousAnswers(mapAnswers);
            setPreviousScores(mapScores);
            // 💡 Note: Jika lo punya state setPreviousScores, panggil di sini
          }
        } else {
          // MCQ logic tetap sama
          const { data: attemptData } = await supabase
            .from("quiz_attempts")
            .select("answers")
            .eq("assessment_id", courseId)
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (attemptData)
            setPreviousAnswers(attemptData.answers || {});
        }
      }

      const params = new URLSearchParams(
        window.location.search,
      );
      if (params.get("review") === "true")
        setIsReviewMode(true);
    } catch (error: any) {
      console.error(error);
      setError("Failed to load data: " + error.message);
    } finally {
      setLoading(false);
    }
  }

  const handleFinalSubmit = async (
    answers: Record<string, string>,
  ) => {
    if (isAdminMode) {
      alert(
        "🛡️ Preview Mode: Admin/Mentor responses are not saved.",
      );
      navigate(-1);
      return;
    }

    try {
      setLoading(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;

      if (!user)
        throw new Error(
          "Authentication failed. Please re-login.",
        );

      const currentCategory = category.toLowerCase();
      let finalScore = 0;
      let isPassed = false;

      if (currentCategory === "multiple choice") {
        let correctCount = 0;
        questions.forEach((q) => {
          if (answers[q.ques_id] === q.correct_answer)
            correctCount++;
        });
        finalScore = Math.round(
          (correctCount / questions.length) * 100,
        );
        isPassed = finalScore >= 70;
      }

      // 🔥 ESSAY: Save directly to essay_answers
      if (currentCategory === "essay") {
        await supabase
          .from("essay_answers")
          .delete()
          .eq("assessment_id", Number(courseId))
          .eq("user_id", user.id);

        const detailAnswers = Object.entries(answers).map(
          ([qId, content]) => ({
            user_id: user.id,
            assessment_id: Number(courseId),
            essay_ques_id: Number(qId),
            answer_content: content,
            score: 0,
          }),
        );

        const { error: ansError } = await supabase
          .from("essay_answers")
          .insert(detailAnswers);
        if (ansError) throw ansError;
      }
      // 🔥 SUBMISSION: Save to submissions table
      else if (currentCategory === "submission") {
        const { error: subError } = await supabase
          .from("submissions")
          .upsert(
            {
              assessment_id: Number(courseId),
              user_id: user.id,
              answer_text: answers.link || "",
              submission_type: "submission",
              status: "pending",
              submitted_at: new Date().toISOString(),
            },
            { onConflict: "user_id,assessment_id" },
          );

        if (subError) throw subError;
      }

      // Record attempt history for all types
      await supabase.from("quiz_attempts").insert([
        {
          user_id: user.id,
          assessment_id: Number(courseId),
          score: finalScore,
          is_passed: isPassed,
          answers: answers,
        },
      ]);

      // Update progress for MCQ (Auto-pass logic)
      if (
        isPassed &&
        actualCourseId &&
        currentCategory === "multiple choice"
      ) {
        await supabase.from("user_content_progress").upsert(
          {
            user_id: user.id,
            course_id: Number(actualCourseId),
            assessment_id: Number(courseId),
            is_completed: true,
            completed_at: new Date().toISOString(),
          },
          { onConflict: "user_id,assessment_id" },
        );
      }

      alert("Assessment submitted successfully!");
      navigate(`/student/course/${actualCourseId}`);
    } catch (error: any) {
      setError("Submit failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading)
    return <LoadingSpinner fullScreen text="Syncing data..." />;

  return (
    <div className="min-h-screen bg-gradient-to-br p-4 sm:p-6 lg:p-8 text-left font-medium">
      <div className="max-w-[95vw] mx-auto space-y-8">
        <PageHeader
          title={
            isReviewMode
              ? "Assessment Review"
              : "Course Assessment"
          }
          description={
            isReviewMode
              ? "Reviewing your submitted answers"
              : "Complete this assessment to progress"
          }
          icon={FileCheck}
        />
        {isAdminMode && (
          <Alert variant="warning">
            Admin Preview Mode: Changes will not be saved.
          </Alert>
        )}
        {error && <Alert variant="error">{error}</Alert>}

        {questions.length > 0 ? (
          category === "essay" ? (
            <EssayQuizInterface
              questions={questions}
              onSubmit={handleFinalSubmit}
              onBack={() => navigate(-1)}
              isReviewMode={isReviewMode}
              previousAnswers={previousAnswers}
              isAdmin={isAdminMode}
              previousScores={previousScores}
            />
          ) : (
            <McqQuizInterface
              questions={questions}
              onSubmit={handleFinalSubmit}
              onBack={() => navigate(-1)}
              isReviewMode={isReviewMode}
              previousAnswers={previousAnswers}
              isAdmin={isAdminMode}
            />
          )
        ) : (
          <Alert variant="info">
            No assessment questions found for this content.
          </Alert>
        )}
      </div>
    </div>
  );
}