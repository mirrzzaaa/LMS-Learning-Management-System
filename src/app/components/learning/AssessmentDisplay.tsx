import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react"; // 🔥 FIX: Ditambahkan useRef ke import
import {
  Target,
  Trophy,
  ChevronRight,
  RotateCcw,
  FileText,
  CheckCircle2,
  Clock,
  BookOpen,
  Eye,
  ExternalLink,
  Upload,
} from "lucide-react";
import { Button } from "../../components/Button";
import { useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import { WysiwygDisplay } from "../coursedetail/AssessmentModal";

interface AssessmentDisplayProps {
  lesson: any;
  isReadOnly: boolean;
  onStartQuiz: (reviewMode?: boolean) => void;
  handleToggleComplete: () => void;
  onProgressUpdate?: () => void;
  onSubmissionStatusChange?: (hasSubmission: boolean) => void;
}

export function AssessmentDisplay({
  lesson,
  isReadOnly,
  onStartQuiz,
  onProgressUpdate,
  onSubmissionStatusChange,
}: AssessmentDisplayProps) {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [existingSubmission, setExistingSubmission] =
    useState<any>(null);
  const [hasQuizAttempt, setHasQuizAttempt] = useState(false);
  const [quizScore, setQuizScore] = useState<number | null>(
    null,
  );

  const [selectedFile, setSelectedFile] = useState<File | null>(
    null,
  );
  const [linkInput, setLinkInput] = useState("");
  const [submitError, setSubmitError] = useState("");

  const isSubmissionType =
    lesson.category?.toLowerCase() === "submission";
  const isEssayType =
    lesson.category?.toLowerCase() === "essay";
  const isManualGraded = isSubmissionType || isEssayType;
  const isAssessment = !!lesson.assessment_id;

  const isPendingGrade =
    existingSubmission?.status === "pending";

  const currentGrade =
    existingSubmission !== null
      ? existingSubmission.score
      : quizScore !== null
        ? quizScore
        : (lesson.grade ?? null);

  const hasAttempted =
    (isManualGraded && !!existingSubmission) ||
    (!isManualGraded && hasQuizAttempt);

  const isPassed =
    !isPendingGrade &&
    currentGrade !== null &&
    Number(currentGrade) >= (lesson.min_score || 70);

  // Boleh resubmit kalau submission, sudah pernah submit, belum pending, belum lulus
  const canResubmit =
    isSubmissionType &&
    hasAttempted &&
    !isPendingGrade &&
    !isPassed;

  const fetchSubmissionHistory = useCallback(async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user || !lesson?.assessment_id) return;

      const aid = Number(lesson.assessment_id);
      const uid = user.id;

      const [subResponse, essayResponse] = await Promise.all([
        supabase
          .from("submissions")
          .select("*")
          .eq("assessment_id", aid)
          .eq("user_id", uid)
          .maybeSingle(),
        supabase
          .from("essay_answers")
          .select("status, score, created_at")
          .eq("assessment_id", aid)
          .eq("user_id", uid),
      ]);

      const subData = subResponse.data;
      const essayRows = essayResponse.data ?? [];
      const essayData =
        essayRows.length > 0 ? essayRows[0] : null;

      if (subData || essayData) {
        // Group essay answers by "session" menggunakan created_at per menit
        // Karena semua soal di-submit barengan, created_at-nya sangat berdekatan

        if (essayRows.length > 0) {
          // Ambil created_at terbaru
          const sortedRows = [...essayRows].sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          );
          const latestTime = new Date(
            sortedRows[0].created_at,
          ).getTime();

          // Ambil semua rows yang disubmit dalam window 60 detik dari yang terbaru
          // (anggap satu attempt = semua soal submit dalam waktu berdekatan)
          const latestAttemptRows = sortedRows.filter(
            (r) =>
              latestTime - new Date(r.created_at).getTime() <
              60_000,
          );

          const allGraded = latestAttemptRows.every(
            (r) => r.status === "graded",
          );
          const totalScore = latestAttemptRows.reduce(
            (sum, r) => sum + (r.score || 0),
            0,
          );

          const combinedStatus = subData || {
            status: allGraded ? "graded" : "pending",
            score: totalScore,
            submitted_at: sortedRows[0].created_at,
          };

          setExistingSubmission(combinedStatus);
        } else {
          // Tidak ada essay, pakai subData saja
          setExistingSubmission(subData);
        }

        if (onSubmissionStatusChange)
          onSubmissionStatusChange(true);
      } else {
        setExistingSubmission(null);
        if (onSubmissionStatusChange)
          onSubmissionStatusChange(false);
      }
    } catch (err) {
      console.error("❌ Error fetching history:", err);
    }
  }, [lesson?.assessment_id, onSubmissionStatusChange]);

  useEffect(() => {
    if (!lesson.assessment_id) return;
    if (isManualGraded) {
      fetchSubmissionHistory();
    } else {
      (async () => {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.user) return;
        const { data: attempt } = await supabase
          .from("quiz_attempts")
          .select("score")
          .eq("assessment_id", lesson.assessment_id)
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        setHasQuizAttempt(!!attempt);
        setQuizScore(attempt?.score ?? null);
      })();
    }
  }, [
    fetchSubmissionHistory,
    isManualGraded,
    lesson.assessment_id,
  ]);

  const handleSubmitSubmission = async () => {
    if (!selectedFile && !linkInput.trim()) {
      setSubmitError(
        "Upload file atau masukkan link terlebih dahulu.",
      );
      return;
    }
    setSubmitError("");
    setSubmitting(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) throw new Error("Not authenticated");

      let fileUrl: string | null = null;

      if (selectedFile) {
        const ext = selectedFile.name.split(".").pop();
        const fileName = `submissions/${lesson.assessment_id}/${user.id}_${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("course-files")
          .upload(fileName, selectedFile, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("course-files")
          .getPublicUrl(fileName);
        fileUrl = urlData.publicUrl;
      }

      const submissionPayload = {
        assessment_id: lesson.assessment_id,
        user_id: user.id,
        file_url: fileUrl,
        answer_text: linkInput.trim() || null,
        submission_type: selectedFile ? "file" : "link",
        status: "pending",
        score: 0,
      };

      const { error: subError } = await supabase
        .from("submissions")
        .upsert(submissionPayload, {
          onConflict: "assessment_id,user_id",
        });

      if (subError) throw subError;

      setSelectedFile(null);
      setLinkInput("");
      if (fileInputRef.current) fileInputRef.current.value = "";

      await fetchSubmissionHistory();
      if (onProgressUpdate) onProgressUpdate();
    } catch (err: any) {
      console.error("❌ Submit error:", err);
      setSubmitError(err.message || "Gagal submit. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-full overflow-y-auto overflow-x-hidden flex items-center justify-center p-6 text-left font-medium">
      <div className="w-full max-w-2xl bg-card border-2 border-border rounded-2xl p-8 shadow-sm space-y-8">
        {/* ── Header Stats ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground tracking-wider">
              Type
            </p>
            <p className="text-sm font-semibold">
              {lesson.type || "Quiz"}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground tracking-wider">
              Category
            </p>
            <p className="text-sm font-semibold capitalize">
              {lesson.category || "General"}
            </p>
          </div>
          <div className="space-y-1 text-center">
            <p className="text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1 tracking-wider">
              <Target className="w-3 h-3 text-destructive" />{" "}
              Min. Score
            </p>
            <p className="text-sm font-semibold text-destructive">
              {lesson.min_score || 70}
            </p>
          </div>
          <div className="space-y-1 text-center">
            <p className="text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1 tracking-wider">
              <Trophy className="w-3 h-3 text-secondary" />{" "}
              Score
            </p>
            <p
              className={`text-sm font-semibold ${isPassed ? "text-green-600" : ""}`}
            >
              {currentGrade !== null ? currentGrade : "-"}
            </p>
          </div>
        </div>

        {/* ── Instructions ── */}
        <div className="pt-6 border-t border-border">
          <p className="text-sm font-semibold mb-3">
            Instructions:
          </p>
          {lesson.instructions ? (
            <WysiwygDisplay
              html={lesson.instructions}
              className="text-muted-foreground"
            />
          ) : (
            <p className="text-muted-foreground text-sm leading-relaxed">
              Follow the guidelines carefully.
            </p>
          )}
        </div>

        {/* ── Status panel: sudah submit (submission / essay) ── */}
        {hasAttempted && (isEssayType || isSubmissionType) && (
          <div className="bg-primary/5 border border-primary/20 rounded-3xl p-6 space-y-4 animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-sm ring-4 ring-primary/10">
                  {isPassed ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : isPendingGrade ? (
                    <Clock className="w-6 h-6" />
                  ) : (
                    <BookOpen className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-primary tracking-widest uppercase">
                    {isPassed
                      ? "Assessment Passed"
                      : isPendingGrade
                        ? "Waiting for Review"
                        : "Assessment Submitted"}
                  </p>
                  <p className="text-[9px] text-muted-foreground">
                    {formatDate(
                      existingSubmission?.submitted_at ||
                        existingSubmission?.updated_at,
                    )}
                  </p>
                </div>
              </div>
              <span
                className={`text-[9px] font-semibold px-3 py-1.5 rounded-lg ${
                  isPassed
                    ? "bg-green-100 text-green-700"
                    : isPendingGrade
                      ? "bg-primary/10 text-primary"
                      : "bg-destructive/10 text-destructive"
                }`}
              >
                {isPassed
                  ? "Passed"
                  : isPendingGrade
                    ? "Pending"
                    : "Not Passed"}
              </span>
            </div>

            {/* Link yang sudah disubmit */}
            {existingSubmission?.answer_text && (
              <a
                href={existingSubmission.answer_text}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl hover:bg-muted transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs font-medium text-primary truncate">
                  {existingSubmission.answer_text}
                </span>
                <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto shrink-0" />
              </a>
            )}

            {/* File yang sudah disubmit */}
            {existingSubmission?.file_url && (
              <a
                href={existingSubmission.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl hover:bg-muted transition-colors"
              >
                <FileText className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs font-medium text-primary truncate">
                  View Submitted File
                </span>
                <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto shrink-0" />
              </a>
            )}
          </div>
        )}

        {/* ── Form Submit / Resubmit (student, submission type only) ── */}
        {!isReadOnly &&
          isSubmissionType &&
          (!hasAttempted || canResubmit) && (
            <div className="space-y-4 pt-2">
              {/* Banner resubmit */}
              {canResubmit && (
                <div className="flex items-center gap-2 p-3 bg-destructive/5 border border-destructive/20 rounded-xl">
                  <RotateCcw className="w-4 h-4 text-destructive shrink-0" />
                  <p className="text-xs text-destructive font-medium">
                    Nilai belum memenuhi minimum. Kamu bisa
                    submit ulang.
                  </p>
                </div>
              )}

              {/* Upload area */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`relative flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed cursor-pointer transition-all ${
                  selectedFile
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50 hover:bg-muted/50"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.zip,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setSelectedFile(file);
                      setSubmitError("");
                    }
                  }}
                />
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Upload className="w-6 h-6 text-primary" />
                </div>
                {selectedFile ? (
                  <div className="text-center">
                    <p className="text-sm font-semibold text-primary">
                      {selectedFile.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {(
                        selectedFile.size /
                        1024 /
                        1024
                      ).toFixed(2)}{" "}
                      MB — Klik untuk ganti
                    </p>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-sm font-semibold text-foreground">
                      Upload Documents
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">
                      PDF, DOC, ZIP, or Images (Max 10MB)
                    </p>
                  </div>
                )}
              </div>

              {/* Input link */}
              <div className="flex items-center gap-3 p-3 bg-muted/50 border border-border rounded-xl">
                <ExternalLink className="w-4 h-4 text-muted-foreground shrink-0" />
                <input
                  type="url"
                  value={linkInput}
                  onChange={(e) => {
                    setLinkInput(e.target.value);
                    setSubmitError("");
                  }}
                  placeholder="Paste your project link (GitHub, Drive, or Portfolio)"
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>

              {/* Submit Error */}
              {submitError && (
                <p className="text-xs text-destructive font-medium">
                  {submitError}
                </p>
              )}

              <Button
                variant="primary"
                onClick={handleSubmitSubmission}
                disabled={
                  submitting ||
                  (!selectedFile && !linkInput.trim())
                }
                className="w-full py-4 gap-3 text-base font-semibold shadow-lg text-white"
              >
                {submitting ? (
                  "Uploading..."
                ) : (
                  <>
                    {canResubmit ? (
                      <RotateCcw className="w-5 h-5" />
                    ) : (
                      <Upload className="w-5 h-5" />
                    )}
                    {canResubmit
                      ? "Resubmit Assessment"
                      : "Submit Assessment"}
                    <ChevronRight className="w-5 h-5" />
                  </>
                )}
              </Button>
            </div>
          )}

        {/* ── Action Buttons ── */}
        <div className="space-y-3">
          {isReadOnly ? (
            // ADMIN / MENTOR view
            <div className="space-y-3">
              {/* Preview Questions — HANYA untuk essay & MCQ, BUKAN submission */}
              {!isSubmissionType && (
                <Button
                  variant="primary"
                  onClick={() => onStartQuiz()}
                  className="w-full py-4 gap-3 text-base font-semibold shadow-lg text-white"
                >
                  <BookOpen className="w-5 h-5" />
                  Preview {lesson.category} Questions
                  <ChevronRight className="w-5 h-5" />
                </Button>
              )}

              {/* View submissions — semua category */}
              <Button
                variant="outline"
                onClick={() => {
                  const roleBase =
                    window.location.pathname.includes("/admin")
                      ? "admin"
                      : "mentor";
                  navigate(
                    `/${roleBase}/assessment/${lesson.assessment_id}/multiple-submissions`,
                  );
                }}
                className="w-full py-3 gap-2 text-xs font-semibold !text-primary border-primary/30 hover:bg-primary/5 rounded-xl"
              >
                <FileText className="w-4 h-4" />
                View All Participant Grades & Submissions
              </Button>
            </div>
          ) : (
            // STUDENT view
            <>
              {/* Tombol Start/Try Again — Essay & MCQ saja */}
              {!isSubmissionType && (
                <Button
                  variant="primary"
                  disabled={
                    submitting ||
                    isPassed ||
                    (hasAttempted && isPendingGrade)
                  }
                  onClick={() => {
                    if (!hasAttempted) {
                      onStartQuiz();
                    } else if (!isPassed) {
                      onStartQuiz(false);
                    }
                  }}
                  className={`w-full py-4 gap-3 text-base font-semibold shadow-lg transition-all text-white ${
                    isPassed
                      ? "!bg-primary !opacity-100 cursor-default"
                      : "!bg-secondary"
                  }`}
                >
                  {isPassed ? (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      Assessment Passed ({currentGrade})
                    </>
                  ) : hasAttempted && isPendingGrade ? (
                    <>
                      <Clock className="w-5 h-5" /> Waiting for
                      Review
                    </>
                  ) : hasAttempted && !isPassed ? (
                    <>
                      <RotateCcw className="w-5 h-5" /> Try
                      Again
                    </>
                  ) : (
                    "Start Assessment"
                  )}
                  {!isPassed && (
                    <ChevronRight className="w-5 h-5" />
                  )}
                </Button>
              )}

              {/* Tombol status submission — pending */}
              {isSubmissionType &&
                hasAttempted &&
                isPendingGrade && (
                  <Button
                    variant="primary"
                    disabled
                    className="w-full py-4 gap-3 text-base font-semibold !bg-primary/60 cursor-not-allowed text-white"
                  >
                    <Clock className="w-5 h-5" /> Waiting for
                    Mentor Review
                  </Button>
                )}

              {/* Tombol status submission — passed */}
              {isSubmissionType && isPassed && (
                <Button
                  variant="primary"
                  disabled
                  className="w-full py-4 gap-3 text-base font-semibold !bg-primary !opacity-100 cursor-default text-white"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Assessment Passed ({currentGrade})
                </Button>
              )}

              {/* Tombol Review Answer — Essay & MCQ lulus saja */}
              {hasAttempted &&
                isPassed &&
                !isSubmissionType && (
                  <Button
                    variant="outline"
                    onClick={() => onStartQuiz(true)}
                    className="w-full py-3 gap-2 text-xs font-semibold !text-primary border-primary/30 hover:bg-primary/5 rounded-xl transition-all active:scale-95"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Review My Answer</span>
                  </Button>
                )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}