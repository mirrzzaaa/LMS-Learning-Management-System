import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import {
  Award,
  TrendingUp,
  Calendar,
  ExternalLink,
} from "lucide-react";
import { motion } from "motion/react";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";

export default function MyCertificates() {
  const navigate = useNavigate();
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    fetchCertificates();
  }, []);

  async function fetchCertificates() {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return navigate("/login");

      setUserName(
        user?.user_metadata?.full_name ||
          user?.user_metadata?.name ||
          "Student",
      );

      // 1. Fetch semua data mentah secara paralel
      const [
        progressRes,
        lessonsRes,
        assessmentsRes,
        contentProgressRes,
        quizAttemptsRes,
        submissionsRes,
        essayAnswersRes, // ✅ BARU: fetch essay_answers
      ] = await Promise.all([
        supabase
          .from("user_course_progress")
          .select(
            `*, courses!inner(title, description, cat_id, mentor_id, categories:cat_id(cat_name), mentor:mentor_id(name))`,
          )
          .eq("user_id", user.id),
        supabase
          .from("lessons")
          .select("lesson_id, sub_modules(course_id)"),
        supabase
          .from("assessments")
          .select(
            "assessment_id, course_id, min_score, category, type",
          ), // ✅ tambah category, type
        supabase
          .from("user_content_progress")
          .select("lesson_id, assessment_id, course_id")
          .eq("user_id", user.id)
          .eq("is_completed", true),
        supabase
          .from("quiz_attempts")
          .select("assessment_id, score")
          .eq("user_id", user.id),
        supabase
          .from("submissions")
          .select("assessment_id, score, status")
          .eq("user_id", user.id),
        supabase
          .from("essay_answers")
          .select("assessment_id, score, status, created_at") // ✅ BARU
          .eq("user_id", user.id),
      ]);

      if (progressRes.error) throw progressRes.error;

      const allLessons = lessonsRes.data || [];
      const allAssessments = assessmentsRes.data || [];
      const myContentProgress = contentProgressRes.data || [];
      const myQuizAttempts = quizAttemptsRes.data || [];
      const mySubmissions = submissionsRes.data || [];
      const myEssayAnswers = essayAnswersRes.data || []; // ✅ BARU

      // 2. Validasi per-kursus — logika identik dengan StudentCertification.tsx
      const transformed =
        progressRes.data
          ?.filter((courseProgress: any) => {
            const cId = courseProgress.course_id;

            // ✅ HAPUS shortcut is_completed — hitung ulang selalu dari raw data
            // (is_completed di DB bisa stale/salah)

            // A. Hitung semua item di kursus ini
            const courseLessons = allLessons.filter(
              (l: any) => l.sub_modules?.course_id === cId,
            );
            const courseAssessments = allAssessments.filter(
              (a: any) => Number(a.course_id) === Number(cId),
            );
            const totalItemsInCourse =
              courseLessons.length + courseAssessments.length;

            if (totalItemsInCourse === 0) return false;

            // B. Cek semua konten sudah selesai
            const completedCount = myContentProgress.filter(
              (cp: any) => Number(cp.course_id) === Number(cId),
            ).length;
            if (completedCount < totalItemsInCourse)
              return false;

            // C. Validasi per-assessment — identik dengan StudentCertification
            let allGradedAndPassed =
              courseAssessments.length > 0;

            for (const a of courseAssessments) {
              const aid = Number(a.assessment_id);
              const minScore: number = a.min_score ?? 70;

              // ✅ Deteksi tipe assessment (sama persis dengan StudentCertification)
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

              if (isFP) {
                // ✅ Final project: harus status === "graded" eksplisit
                const gradedSub = mySubmissions.find(
                  (s) =>
                    s.assessment_id === aid &&
                    s.status === "graded",
                );
                if (gradedSub) {
                  graded = true;
                  const score = gradedSub.score;
                  passed = score !== null && score >= minScore;
                }
              } else if (isEssay) {
                // ✅ Essay: window 60 detik, semua row harus graded
                const answers = myEssayAnswers.filter(
                  (r) => r.assessment_id === aid,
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
                      latestTime -
                        new Date(r.created_at).getTime() <
                      60000,
                  );
                  const allRowsGraded = latestRows.every(
                    (r) => r.status === "graded",
                  );
                  if (allRowsGraded) {
                    graded = true;
                    const score = latestRows.reduce(
                      (sum, r) => sum + (r.score || 0),
                      0,
                    );
                    passed = score >= minScore;
                  }
                }
              } else {
                // ✅ MCQ: ambil best attempt (score tertinggi), bukan yang pertama
                const attempts = myQuizAttempts.filter(
                  (q) => q.assessment_id === aid,
                );
                if (attempts.length > 0) {
                  graded = true;
                  const best = attempts.reduce((b, c) =>
                    (c.score ?? 0) > (b.score ?? 0) ? c : b,
                  );
                  const score = best.score;
                  passed = score !== null && score >= minScore;
                }
              }

              if (!graded || !passed) {
                allGradedAndPassed = false;
                break; // early exit
              }
            }

            return allGradedAndPassed;
          })
          .map((item: any) => ({
            course_id: item.course_id,
            course_title: item.courses?.title,
            course_description: item.courses?.description,
            course_category:
              item.courses?.categories?.cat_name || "General",
            mentor_name:
              item.courses?.mentor?.name || "Nortis AI Expert",
            completed_at: item.completed_at,
          })) || [];

      setCertificates(transformed);
    } catch (err) {
      console.error("❌ Certificate Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return "Date not available";
    return new Date(dateString).toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (loading)
    return (
      <LoadingSpinner
        fullScreen
        text="Checking your achievements..."
      />
    );

  return (
    <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8 text-left">
      <PageHeader
        title="My Certificates"
        description={`Your official achievements at Nortis AI Academy. Keep it up, ${userName}!`}
        icon={Award}
      />

      {certificates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {certificates.map((cert, index) => (
            <motion.div
              key={cert.course_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="group overflow-hidden border-2 hover:border-primary transition-all flex flex-col h-full shadow-sm hover:shadow-xl">
                <div className="h-2 bg-gradient-to-r from-primary to-secondary" />
                <div className="p-7 space-y-5 flex flex-col flex-1">
                  <div className="flex justify-between items-start">
                    <div className="p-3 bg-primary/10 rounded-xl text-primary">
                      <Award className="w-8 h-8" />
                    </div>
                  </div>

                  <div className="flex-1 space-y-2">
                    <h3 className="text-xl font-semibold leading-tight">
                      {cert.course_title}
                    </h3>
                    <Badge
                      variant="outline"
                      className="text-[9px] font-semibold tracking-widest"
                    >
                      {cert.course_category}
                    </Badge>
                    <div
                      className="text-sm text-muted-foreground line-clamp-2 font-medium prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{
                        __html: cert.course_description || "",
                      }}
                    />
                  </div>

                  <div className="pt-4 border-t border-dashed space-y-3">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                      <Calendar className="w-4 h-4" />
                      <span>
                        Earned on{" "}
                        {formatDate(cert.completed_at)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                      <TrendingUp className="w-4 h-4" />
                      <span>
                        Mentor: <b>{cert.mentor_name}</b>
                      </span>
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    onClick={() =>
                      navigate(
                        `/student/course/${cert.course_id}/certification`,
                      )
                    }
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View Certificate
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-32 bg-card border-2 border-dashed rounded-[3rem] space-y-6">
          <Award className="w-20 h-20 mx-auto text-muted-foreground opacity-20" />
          <h3 className="text-2xl font-semibold">
            No Certificates Ready
          </h3>
          <p className="text-muted-foreground max-w-sm mx-auto font-medium">
            Sertifikat kamu akan muncul di sini setelah kamu
            menyelesaikan materi dan lulus semua assessment yang
            tersedia.
          </p>
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate("/student/mycourse")}
          >
            Continue Learning
          </Button>
        </div>
      )}
    </div>
  );
}