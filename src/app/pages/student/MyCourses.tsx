import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../components/Button";
import {
  BookOpen,
  Award,
  Plus,
  Brain,
  TrendingUp,
} from "lucide-react";
import {
  publicApiCall,
  supabase,
} from "/src/utils/supabase-client";
import * as Progress from "@radix-ui/react-progress";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import { Card } from "../../components/ui/Card";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { motion } from "motion/react";

export default function MyCourses() {
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [progress, setProgress] = useState<Record<string, any>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (sessionId) {
      loadData();
    } else {
      navigate("/login");
    }
  }, [navigate]);

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const {
        data: { user },
      } = await supabase.auth.getUser();
      const myUserId = user?.id;
      if (!myUserId) throw new Error("User session not found");

      const [
        coursesRes,
        enrollmentsRes,
        lessonsRes,
        assessmentsRes,
        contentProgressRes,
        quizAttemptsRes,
        submissionsRes,
        essayAnswersRes, // ← TAMBAHAN: essay_answers
        courseProgressRes,
      ] = await Promise.all([
        publicApiCall("/courses"),
        publicApiCall("/enrollments"),
        supabase
          .from("lessons")
          .select("lesson_id, sub_modules(course_id)"),
        supabase
          .from("assessments")
          .select(
            "assessment_id, course_id, min_score, category, type",
          ),
        supabase
          .from("user_content_progress")
          .select("*")
          .eq("user_id", myUserId)
          .eq("is_completed", true),
        supabase
          .from("quiz_attempts")
          .select("assessment_id, score")
          .eq("user_id", myUserId)
          .order("created_at", { ascending: false }),
        supabase
          .from("submissions")
          .select("assessment_id, score, status")
          .eq("user_id", myUserId),
        // ← TAMBAHAN: Ambil essay_answers dengan created_at untuk grouping
        supabase
          .from("essay_answers")
          .select("assessment_id, score, status, created_at")
          .eq("user_id", myUserId),
        supabase
          .from("user_course_progress")
          .select("course_id, is_completed")
          .eq("user_id", myUserId),
      ]);

      const allCourses =
        coursesRes.courses || coursesRes.data || [];
      const allEnrollments =
        enrollmentsRes.enrollments || enrollmentsRes.data || [];
      const allLessons = lessonsRes.data || [];
      const allAssessments = assessmentsRes.data || [];
      const myContentProgress = contentProgressRes.data || [];
      const myQuizAttempts = quizAttemptsRes.data || [];
      const mySubmissions = submissionsRes.data || [];
      const myEssayAnswers = essayAnswersRes.data || []; // ← TAMBAHAN
      const myCourseProgress = courseProgressRes.data || [];

      const myEnrolledCourses = allCourses.filter(
        (course: any) =>
          allEnrollments.some(
            (en: any) =>
              Number(en.course_id) ===
                Number(course.course_id) &&
              en.user_id === myUserId,
          ),
      );

      const progressMap: Record<string, any> = {};

      myEnrolledCourses.forEach((course: any) => {
        const cId = course.course_id;

        // 1. Hitung total item (lessons + assessments)
        const courseLessons = allLessons.filter(
          (l: any) => l.sub_modules?.course_id === cId,
        );
        const courseAssessments = allAssessments.filter(
          (a: any) => a.course_id === cId,
        );
        const totalItems =
          courseLessons.length + courseAssessments.length;
        const completedItemsCount = myContentProgress.filter(
          (cp: any) => cp.course_id === cId,
        ).length;

        // 2. Validasi per-assessment — sama persis dengan StudentCourseDetail
        const allAssessmentsGradedAndPassed =
          courseAssessments.every((a: any) => {
            const aid = Number(a.assessment_id);
            const minScore = a.min_score ?? 70;

            const isFP =
              a.category?.toLowerCase() === "final_project" ||
              a.type?.toLowerCase() === "final_project" ||
              a.category?.toLowerCase() === "submission" ||
              a.type?.toLowerCase() === "submission";
            const isEssay =
              a.category?.toLowerCase() === "essay" ||
              a.type?.toLowerCase() === "essay";

            if (isFP) {
              // Final project: harus ada submission dengan status 'graded'
              const gradedSub = mySubmissions.find(
                (s: any) =>
                  s.assessment_id === aid &&
                  s.status === "graded",
              );
              if (!gradedSub) return false;
              return (
                gradedSub.score !== null &&
                gradedSub.score >= minScore
              );
            } else if (isEssay) {
              // Essay: ambil semua jawaban untuk assessment ini
              const answers = myEssayAnswers.filter(
                (e: any) => e.assessment_id === aid,
              );
              if (answers.length === 0) return false;

              // Grup attempt terbaru pakai window 60 detik
              // (konsisten dengan AssessmentDisplay & StudentCourseDetail)
              const sortedAnswers = [...answers].sort(
                (a: any, b: any) =>
                  new Date(b.created_at).getTime() -
                  new Date(a.created_at).getTime(),
              );
              const latestTime = new Date(
                sortedAnswers[0].created_at,
              ).getTime();
              const latestAttemptRows = sortedAnswers.filter(
                (r: any) =>
                  latestTime -
                    new Date(r.created_at).getTime() <
                  60_000,
              );

              // Semua soal dalam attempt terbaru harus sudah di-grade
              const allGraded = latestAttemptRows.every(
                (r: any) => r.status === "graded",
              );
              if (!allGraded) return false;

              // Jumlahkan score semua soal (bukan satu soal saja)
              const totalScore = latestAttemptRows.reduce(
                (sum: number, r: any) => sum + (r.score || 0),
                0,
              );
              return totalScore >= minScore;
            } else {
              // MCQ quiz: pakai best attempt score
              const attempts = myQuizAttempts.filter(
                (q: any) => q.assessment_id === aid,
              );
              if (attempts.length === 0) return false;
              const bestScore = Math.max(
                ...attempts.map((q: any) => q.score ?? 0),
              );
              return bestScore >= minScore;
            }
          });

        // 3. Shortcut dari DB kalau sudah pernah di-mark completed
        const dbIsCompleted =
          myCourseProgress.find(
            (p: any) => Number(p.course_id) === Number(cId),
          )?.is_completed === true;

        // 4. Kalkulasi persentase akhir
        const isFullyEligible =
          dbIsCompleted ||
          (allAssessmentsGradedAndPassed &&
            completedItemsCount === totalItems &&
            totalItems > 0);

        let percentage = 0;
        if (isFullyEligible) {
          percentage = 100;
        } else if (totalItems > 0) {
          percentage = Math.min(
            Math.round(
              (completedItemsCount / totalItems) * 100,
            ),
            99,
          );
        }

        progressMap[cId] = {
          progress_percentage: percentage,
          is_completed: isFullyEligible,
        };
      });

      setEnrollments(myEnrolledCourses);
      setProgress(progressMap);
    } catch (error: any) {
      console.error("❌ Failed to load data:", error);
      setError("Please restart!");
    } finally {
      setLoading(false);
    }
  }

  const getProgressValue = (courseId: string) =>
    progress[courseId]?.progress_percentage || 0;
  const completedCourses = Object.values(progress).filter(
    (p: any) => p.is_completed,
  ).length;

  if (loading)
    return (
      <LoadingSpinner
        fullScreen
        text="Loading your courses..."
      />
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="My Learning Path"
          description="Master your skills and track your achievements"
          icon={BookOpen}
          action={
            <Button
              variant="primary"
              onClick={() => {
                navigate("/explore-courses");
                window.scrollTo(0, 0);
              }}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Enroll in New Course
            </Button>
          }
        />

        {error && <Alert variant="error">{error}</Alert>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Active Courses"
            value={enrollments.length}
            icon={BookOpen}
            color="primary"
          />
          <StatCard
            title="Completed"
            value={completedCourses}
            icon={Award}
            color="success"
          />
          <StatCard
            title="Average Progress"
            value={`${Math.round(Object.values(progress).reduce((sum: number, p: any) => sum + (p.progress_percentage || 0), 0) / (Object.keys(progress).length || 1))}%`}
            icon={TrendingUp}
            color="secondary"
          />
        </div>

        <Card title="Continue Learning">
          {enrollments.length === 0 ? (
            <div className="text-center py-20">
              <Brain className="w-20 h-20 text-muted-foreground mx-auto mb-6 opacity-50" />
              <h3 className="text-2xl font-semibold mb-3">
                Your classroom is empty
              </h3>
              <p className="text-muted-foreground mb-8 text-lg">
                Start your AI journey today by exploring our
                expert-led courses.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {enrollments.map((course) => {
                const progressPercent = getProgressValue(
                  course.course_id,
                );

                return (
                  <motion.div
                    key={course.course_id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ y: -8 }}
                    className="group bg-card border-2 border-border rounded-2xl overflow-hidden hover:transition-all hover:shadow-xl flex flex-col h-full"
                  >
                    <div className="h-44 bg-gradient-to-br from-primary/10 to-secondary/10 relative overflow-hidden m-2 rounded-2xl">
                      {course.image_url ? (
                        <img
                          src={course.image_url}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          alt={course.title}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <BookOpen className="w-16 h-16 text-primary/30" />
                        </div>
                      )}
                      <div className="absolute top-3 right-3 bg-primary text-primary-foreground px-3 py-1 rounded-lg text-sm font-semibold shadow-lg">
                        {progressPercent}%
                      </div>
                    </div>

                    <div className="p-6 flex flex-col flex-grow">
                      <h3 className="text-lg font-semibold mb-3 line-clamp-2 min-h-[3.5rem] text-left">
                        {course.title}
                      </h3>

                      <div className="mb-6 mt-auto">
                        <div className="flex items-center justify-between text-sm mb-2">
                          <span className="text-muted-foreground font-medium">
                            Overall Progress
                          </span>
                          <span className="font-semibold text-primary">
                            {progressPercent}%
                          </span>
                        </div>
                        <Progress.Root className="relative overflow-hidden bg-muted rounded-full h-3 border border-border">
                          <Progress.Indicator
                            className="bg-gradient-to-r from-primary to-secondary h-full transition-all duration-1000 ease-out"
                            style={{
                              transform: `translateX(-${100 - progressPercent}%)`,
                            }}
                          />
                        </Progress.Root>
                      </div>

                      <Button
                        variant="primary"
                        className="w-full"
                        onClick={() =>
                          navigate(
                            `/student/course/${course.course_id}`,
                          )
                        }
                      >
                        Resume Lesson
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}