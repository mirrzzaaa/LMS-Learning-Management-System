import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import {
  PlayCircle,
  FileText,
  ChevronLeft,
  CheckCircle2,
  Circle,
  Trophy,
  BookOpen,
  Lock,
  Target,
  Award,
  MessageSquare,
  Star,
} from "lucide-react";
import { Button } from "../../components/Button";
import { motion, AnimatePresence } from "motion/react";
import { CertificateView } from "../../components/learning/CertificateView";
import { CourseReviewForm } from "../../components/review/CourseReviewForm";
import { useManagementCourseDetail } from "../../hooks/useManagementCourseDetail";

export default function StudentCourseDetail() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const { course, loading, error, ratingStats, refresh } =
    useManagementCourseDetail(courseId);

  const [completedIds, setCompletedIds] = useState<number[]>(
    [],
  );
  const [studentName, setStudentName] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [showFullCert, setShowFullCert] = useState(false);
  const [userReview, setUserReview] = useState<any>(null);
  const [courseProgress, setCourseProgress] =
    useState<any>(null);

  // ✅ Ubah: pisahkan state untuk kondisi sertifikat yang lebih jelas
  const [allAssessmentsGraded, setAllAssessmentsGraded] =
    useState(false);
  const [finalGrade, setFinalGrade] = useState<number | null>(
    null,
  );

  // ✅ BARU: Track status tiap assessment secara individual
  const [assessmentStatuses, setAssessmentStatuses] = useState<{
    [assessmentId: number]: {
      graded: boolean; // sudah dinilai (ada score)
      passed: boolean; // score >= min_score
      score: number | null;
      minScore: number;
    };
  }>({});

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (!sessionId) {
      navigate("/login");
      return;
    }
    fetchStudentProgress();
  }, [courseId, course]);

  async function fetchStudentProgress() {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      setUserId(user.id);
      setStudentName(user.user_metadata?.name || "Student");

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

      // ✅ PENTING: Ambil data progress tanpa mempercayai is_completed dari DB
      // is_completed di DB bisa stale/salah, kita hitung ulang dari sisi frontend
      const { data: mainProgress } = await supabase
        .from("user_course_progress")
        .select(
          "accumulated_quiz_score, final_project_score, is_completed",
        )
        .eq("user_id", user.id)
        .eq("course_id", courseId)
        .maybeSingle();
      setCourseProgress(mainProgress);

      const { data: existingReview } = await supabase
        .from("reviews")
        .select("*")
        .eq("course_id", courseId)
        .eq("user_id", user.id)
        .maybeSingle();
      setUserReview(existingReview);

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

      // Ambil semua assessment dari struktur kursus
      const allAssessmentItems =
        course?.structure
          ?.flatMap((mod: any) => mod.allItems)
          ?.filter(
            (item: any) => item.itemType === "assessment",
          ) || [];

      if (allAssessmentItems.length === 0) {
        // Tidak ada assessment, tidak ada yang perlu divalidasi
        setAllAssessmentsGraded(true);
        return;
      }

      const assessmentIds = allAssessmentItems.map(
        (i: any) => i.assessment_id,
      );

      // MCQ quiz → quiz_attempts
      const { data: allQuizAttempts } = await supabase
        .from("quiz_attempts")
        .select("assessment_id, score, is_passed")
        .eq("user_id", user.id)
        .in("assessment_id", assessmentIds);

      // Final project → submissions (status must be 'graded', score=0 default means ungraded)
      const { data: allSubmissions } = await supabase
        .from("submissions")
        .select("assessment_id, score, status")
        .eq("user_id", user.id)
        .in("assessment_id", assessmentIds);

      // Essay → essay_answers (status must be 'graded', score=0 default means ungraded)
      const { data: allEssayAnswers } = await supabase
        .from("essay_answers")
        .select("assessment_id, score, status, created_at");

      // ✅ Build per-assessment status
      const newStatuses: typeof assessmentStatuses = {};
      const weightedScores: {
        score: number;
        isFinalProject: boolean;
      }[] = [];
      let allGradedAndPassed = true;

      allAssessmentItems.forEach((item: any) => {
        const aid = Number(item.assessment_id);
        const isFP =
          item.category?.toLowerCase() === "final_project" ||
          item.type?.toLowerCase() === "final_project" ||
          item.category?.toLowerCase() === "submission" ||
          item.type?.toLowerCase() === "submission";
        const isEssay =
          item.category?.toLowerCase() === "essay" ||
          item.type?.toLowerCase() === "essay";
        const minScore: number = item.min_score ?? 70;

        let graded = false;
        let passed = false;
        let score: number | null = null;

        if (isFP) {
          // Final project: graded only when status = 'graded' explicitly
          // score=0 from DB default does NOT mean graded
          const gradedSubmission = allSubmissions?.find(
            (s) =>
              s.assessment_id === aid && s.status === "graded",
          );
          if (gradedSubmission) {
            graded = true;
            score = gradedSubmission.score;
            passed = score !== null && score >= minScore;
          }
          // pending/no submission → graded stays false
        } else if (isEssay) {
          const answers =
            allEssayAnswers?.filter(
              (a) => a.assessment_id === aid,
            ) || [];

          if (answers.length === 0) {
            // Belum submit sama sekali
            graded = false;
          } else {
            // Grup berdasarkan attempt terbaru (window 60 detik, sama seperti AssessmentDisplay)
            const sortedAnswers = [...answers].sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime(),
            );
            const latestTime = new Date(
              sortedAnswers[0].created_at,
            ).getTime();
            const latestAttemptRows = sortedAnswers.filter(
              (r) =>
                latestTime - new Date(r.created_at).getTime() <
                60_000,
            );

            const allGraded = latestAttemptRows.every(
              (r) => r.status === "graded",
            );

            if (allGraded) {
              graded = true;
              score = latestAttemptRows.reduce(
                (sum, r) => sum + (r.score || 0),
                0,
              );
              passed = score >= minScore;
            }
            // Kalau ada yang masih pending → graded tetap false
          }
          // pending/no answer → graded stays false
        } else {
          // MCQ quiz: graded as soon as there's any attempt (auto-scored)
          const attempts =
            allQuizAttempts?.filter(
              (a) => a.assessment_id === aid,
            ) || [];
          if (attempts.length > 0) {
            graded = true;
            // Use best attempt score
            const bestAttempt = attempts.reduce((best, curr) =>
              (curr.score ?? 0) > (best.score ?? 0)
                ? curr
                : best,
            );
            score = bestAttempt.score;
            passed = score !== null && score >= minScore;
          }
        }

        newStatuses[aid] = { graded, passed, score, minScore };

        // ✅ Sertifikat hanya bisa muncul jika SEMUA assessment graded DAN passed
        if (!graded || !passed) {
          allGradedAndPassed = false;
        }

        // Kumpulkan untuk weighted final grade (hanya yang lulus)
        if (graded && passed && score !== null) {
          weightedScores.push({ score, isFinalProject: isFP });
        }
      });

      setAssessmentStatuses(newStatuses);
      setAllAssessmentsGraded(allGradedAndPassed);

      // Hitung final grade dari yang lulus saja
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
        setFinalGrade(Math.round(weightedSum / totalWeight));
      }

      // ✅ Jika sekarang eligible tapi DB belum update is_completed → update DB
      const totalItems =
        course?.structure?.reduce(
          (acc: number, mod: any) =>
            acc + (mod.allItems?.length || 0),
          0,
        ) || 0;
      const currentDoneIds = [
        ...(progressData
          ?.map((p) => p.lesson_id)
          .filter(Boolean) || []),
        ...(progressData
          ?.map((p) => p.assessment_id)
          .filter(Boolean) || []),
      ];
      const allContentDone =
        currentDoneIds.length === totalItems && totalItems > 0;

      if (
        allGradedAndPassed &&
        allContentDone &&
        !mainProgress?.is_completed
      ) {
        // Update is_completed di DB hanya jika memang sudah benar-benar selesai
        await supabase
          .from("user_course_progress")
          .update({
            is_completed: true,
            completed_at: new Date().toISOString(),
          })
          .eq("user_id", user.id)
          .eq("course_id", courseId);
      }

      // ✅ Sebaliknya: jika DB bilang completed tapi ternyata belum, reset
      if (
        mainProgress?.is_completed &&
        (!allGradedAndPassed || !allContentDone)
      ) {
        await supabase
          .from("user_course_progress")
          .update({ is_completed: false, completed_at: null })
          .eq("user_id", user.id)
          .eq("course_id", courseId);
      }
    } catch (err) {
      console.error("Error fetching progress:", err);
    }
  }

  const totalItems =
    course?.structure?.reduce(
      (acc: number, mod: any) =>
        acc + (mod.allItems?.length || 0),
      0,
    ) || 0;

  // ✅ isEligibleForCert: TIDAK lagi pakai shortcut is_completed dari DB
  // Semua kondisi harus dipenuhi:
  // 1. Semua konten (lesson + assessment) selesai
  // 2. Semua assessment sudah dinilai
  // 3. Semua assessment lulus min_score
  const isEligibleForCert =
    completedIds.length === totalItems &&
    totalItems > 0 &&
    allAssessmentsGraded; // allAssessmentsGraded sudah mencakup graded + passed + final project

  const progressPercentage = isEligibleForCert
    ? 100
    : totalItems > 0
      ? Math.min(
          Math.round((completedIds.length / totalItems) * 100),
          99,
        )
      : 0;

  const isItemDone = (id: number | string) =>
    completedIds.includes(Number(id));

  if (loading)
    return (
      <div className="p-20 text-center animate-pulse text-primary font-semibold">
        Loading roadmap...
      </div>
    );

  return (
    <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-10">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4 text-left">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/student/mycourse")}
            className="-ml-2"
          >
            <ChevronLeft className="w-4 h-4 mr-1" /> Back to My
            Courses
          </Button>
          <h1 className="text-4xl font-semibold tracking-tight">
            {course?.title}
          </h1>
          <div
            className="text-muted-foreground text-lg max-w-2xl prose prose-sm"
            dangerouslySetInnerHTML={{
              __html: course?.description || "",
            }}
          />
        </div>

        {/* Progress Tracker */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-center gap-6 shadow-sm">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <svg
              className="w-full h-full transform -rotate-90"
              viewBox="0 0 64 64"
            >
              <circle
                cx="32"
                cy="32"
                r="26"
                stroke="currentColor"
                strokeWidth="6"
                fill="transparent"
                className="text-amber-200"
              />
              <circle
                cx="32"
                cy="32"
                r="26"
                stroke="currentColor"
                strokeWidth="6"
                fill="transparent"
                strokeDasharray={163.36}
                strokeDashoffset={
                  163.36 - (163.36 * progressPercentage) / 100
                }
                className="text-amber-500 transition-all duration-1000 ease-out"
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-[11px] font-semibold text-amber-700">
              {progressPercentage}%
            </span>
          </div>
          <div className="text-left">
            <p className="text-[10px] font-semibold text-amber-600 tracking-widest">
              Your Progress
            </p>
            <p className="text-2xl font-semibold text-amber-900 leading-tight">
              {completedIds.length}{" "}
              <span className="text-xs font-semibold text-amber-700/60">
                Items Done
              </span>
            </p>
          </div>
        </div>
      </div>

      <hr className="border-border" />

      {/* Roadmap Content */}
      <div className="relative space-y-12 pb-10">
        <div className="absolute left-[19px] top-2 bottom-2 w-0.5 bg-muted-foreground/20" />
        {course?.structure?.map((module: any) => (
          <div
            key={module.sub_id}
            className="relative pl-12 text-left"
          >
            <div className="absolute left-0 top-0 w-10 h-10 bg-background border-4 border-primary rounded-full flex items-center justify-center z-10 shadow-sm">
              <BookOpen className="w-4 h-4 text-primary" />
            </div>

            <div className="space-y-6">
              <h2 className="text-xl font-semibold tracking-widest text-primary/80">
                Chapter {module.order_index}: {module.sub_title}
              </h2>

              <div className="grid gap-4">
                {module.allItems?.map(
                  (item: any, idx: number) => {
                    const isTypeLesson =
                      item.itemType === "lesson";
                    const itemId = isTypeLesson
                      ? item.lesson_id
                      : item.assessment_id;
                    const done = isItemDone(itemId);

                    // ✅ Tampilkan info nilai assessment
                    const assessmentStatus = !isTypeLesson
                      ? assessmentStatuses[
                          Number(item.assessment_id)
                        ]
                      : null;

                    const allContentsFlat =
                      course?.structure?.flatMap(
                        (m: any) => m.allItems,
                      ) || [];
                    const currentGlobalIdx =
                      allContentsFlat.findIndex(
                        (content: any) =>
                          (content.lesson_id ||
                            content.assessment_id) === itemId,
                      );
                    const prevItem =
                      currentGlobalIdx > 0
                        ? allContentsFlat[currentGlobalIdx - 1]
                        : null;
                    const isPrevDone = prevItem
                      ? isItemDone(
                          prevItem.lesson_id ||
                            prevItem.assessment_id,
                        )
                      : true;
                    const isLocked =
                      (idx !== 0 || module.order_index !== 1) &&
                      !isPrevDone;

                    return (
                      <div
                        key={`${item.itemType}-${itemId}`}
                        onClick={() =>
                          !isLocked &&
                          navigate(
                            `/student/course/${courseId}/learn/${item.itemType}/${itemId}`,
                          )
                        }
                        className={`group relative flex items-center justify-between p-5 rounded-2xl border-2 transition-all ${
                          isLocked
                            ? "bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed"
                            : done
                              ? "bg-primary/5 border-primary/30 cursor-pointer hover:border-primary/50 shadow-sm"
                              : "bg-card border-border hover:border-primary/50 hover:shadow-md cursor-pointer"
                        }`}
                      >
                        <div
                          className={`absolute -left-[37px] w-4 h-4 rounded-full border-2 z-20 ${
                            done
                              ? "bg-primary border-primary"
                              : isLocked
                                ? "bg-slate-200 border-slate-300"
                                : "bg-background border-muted-foreground/30"
                          }`}
                        />

                        <div className="flex items-center gap-4">
                          <div
                            className={`p-3 rounded-xl ${
                              isLocked
                                ? "bg-slate-200 text-slate-400"
                                : done
                                  ? "bg-primary/10 text-primary"
                                  : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
                            }`}
                          >
                            {isLocked ? (
                              <Lock className="w-5 h-5" />
                            ) : !isTypeLesson ? (
                              <Target className="w-5 h-5" />
                            ) : item.content_type?.toLowerCase() ===
                              "video" ? (
                              <PlayCircle className="w-5 h-5" />
                            ) : (
                              <FileText className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <h4
                              className={`font-semibold transition-colors ${
                                isLocked
                                  ? "text-slate-500"
                                  : done
                                    ? "text-primary-900"
                                    : "text-slate-800 group-hover:text-primary"
                              }`}
                            >
                              {item.title}
                            </h4>
                            <p className="text-[10px] font-semibold text-muted-foreground opacity-60">
                              {isLocked
                                ? "Locked"
                                : item.content_type ||
                                  item.category ||
                                  "Content"}
                            </p>

                            {/* ✅ Assessment status badge */}
                            {!isTypeLesson &&
                              assessmentStatus && (
                                <p
                                  className={`text-[10px] font-semibold mt-0.5 ${
                                    !assessmentStatus.graded
                                      ? "text-amber-500"
                                      : assessmentStatus.passed
                                        ? "text-green-600"
                                        : "text-red-500"
                                  }`}
                                >
                                  {!assessmentStatus.graded
                                    ? "Awaiting review"
                                    : assessmentStatus.passed
                                      ? `✓ Passed — Score: ${assessmentStatus.score}`
                                      : `✗ Not passed`}
                                </p>
                              )}
                          </div>
                        </div>

                        {isLocked ? (
                          <Lock className="w-5 h-5 text-slate-300" />
                        ) : done ? (
                          <CheckCircle2 className="w-6 h-6 text-primary" />
                        ) : (
                          <Circle className="w-6 h-6 text-muted-foreground/20 group-hover:text-primary/40" />
                        )}
                      </div>
                    );
                  },
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Certificate Section */}
        <div className="relative pl-12 text-left">
          <div
            className={`absolute left-0 top-0 w-10 h-10 border-4 rounded-full flex items-center justify-center z-10 shadow-lg ${
              isEligibleForCert
                ? "bg-primary border-primary"
                : "bg-slate-200 border-slate-300"
            }`}
          >
            <Trophy
              className={`w-4 h-4 ${isEligibleForCert ? "text-white" : "text-slate-400"}`}
            />
          </div>
          <div className="space-y-6">
            <div
              onClick={() =>
                isEligibleForCert &&
                setShowFullCert(!showFullCert)
              }
              className={`group relative flex items-center justify-between p-6 rounded-2xl border-2 transition-all ${
                isEligibleForCert
                  ? "bg-primary/5 border-primary text-primary cursor-pointer hover:bg-primary hover:text-white"
                  : "bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className={`p-3 rounded-xl ${
                    isEligibleForCert
                      ? "bg-primary text-white group-hover:bg-white group-hover:text-primary"
                      : "bg-slate-200 text-slate-400"
                  }`}
                >
                  {isEligibleForCert ? (
                    <Award className="w-6 h-6" />
                  ) : (
                    <Lock className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h4 className="text-xl font-semibold leading-none">
                    {isEligibleForCert
                      ? "Claim Your Certificate"
                      : "Certificate Locked"}
                  </h4>
                  <p className="text-[10px] font-semibold mt-1 tracking-widest opacity-70">
                    {isEligibleForCert
                      ? `Final Grade: ${finalGrade ?? "-"} / 100`
                      : (() => {
                          const ungradedCount = Object.values(
                            assessmentStatuses,
                          ).filter((s) => !s.graded).length;
                          const failedCount = Object.values(
                            assessmentStatuses,
                          ).filter(
                            (s) => s.graded && !s.passed,
                          ).length;
                          if (ungradedCount > 0)
                            return `${ungradedCount} assessment${ungradedCount > 1 ? "s" : ""} awaiting review. Please wait for mentor grading.`;
                          if (failedCount > 0)
                            return `${failedCount} assessment${failedCount > 1 ? "s" : ""} below minimum score. Please retry.`;
                          return "Complete all lessons and assessments to unlock your certificate.";
                        })()}
                  </p>
                </div>
              </div>
              {isEligibleForCert ? (
                <ChevronLeft
                  className={`w-5 h-5 transition-transform ${showFullCert ? "rotate-90" : "-rotate-90"}`}
                />
              ) : (
                <Lock className="w-5 h-5 opacity-30" />
              )}
            </div>
            <AnimatePresence>
              {showFullCert && isEligibleForCert && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-white border-2 border-primary/20 rounded-[2.5rem] p-10 flex flex-col items-center">
                    <CertificateView
                      studentName={studentName}
                      courseTitle={course?.title}
                      completionDate={new Date().toLocaleDateString(
                        "id-ID",
                        {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        },
                      )}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Review Section */}
      {isEligibleForCert && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="pt-6 space-y-6 pb-10 text-left"
        >
          <div className="flex items-center gap-3 border-b-2 border-muted pb-4">
            <MessageSquare className="text-primary w-6 h-6" />
            <h2 className="text-2xl font-semibold text-[#094F40]">
              Review the course
            </h2>
          </div>
          <div className="w-full">
            {!userReview ? (
              <CourseReviewForm
                courseId={Number(courseId)}
                userId={userId!}
                studentName={studentName}
                onSuccess={fetchStudentProgress}
              />
            ) : (
              <div className="mt-6 p-8 bg-slate-50 border-2 border-slate-200 rounded-[2.5rem] relative overflow-hidden">
                <div className="absolute -top-4 -right-4 opacity-5">
                  <MessageSquare size={120} />
                </div>
                <h3 className="text-sm font-semibold text-slate-400 mb-4">
                  Your Submitted Review
                </h3>
                <div className="flex gap-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={20}
                      className={
                        i < userReview.rating
                          ? "fill-[#C59A35] text-[#C59A35]"
                          : "text-slate-200"
                      }
                    />
                  ))}
                </div>
                <p className="text-lg text-slate-700 font-semibold">
                  "
                  {userReview.comment || "No comment provided."}
                  "
                </p>
                <p className="mt-6 text-[10px] font-semibold text-primary bg-primary/10 w-fit px-3 py-1 rounded-full">
                  Posted on{" "}
                  {new Date(
                    userReview.created_at,
                  ).toLocaleDateString()}
                </p>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}