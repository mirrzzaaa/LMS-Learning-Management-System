import React, { useState, useMemo, useEffect } from "react";
import {
  ChevronLeft,
  Send,
  HelpCircle,
  Trophy,
} from "lucide-react";
import { Button } from "./Button";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { Alert } from "/src/app/components/ui/Alert";
import { AnimatePresence } from "motion/react";

interface EssayQuizProps {
  questions: any[];
  onBack: () => void;
  onSubmit: (answers: Record<string, string>) => void;
  isAdmin?: boolean;
  isMentor?: boolean;
  isReviewMode?: boolean;
  isGradingMode?: boolean;
  previousAnswers?: Record<string, string>;
  previousScores?: Record<string, number>;
  onSaveGrades?: (grades: Record<string, number>) => void;
}

export function EssayQuizInterface({
  questions = [],
  onBack,
  onSubmit,
  isAdmin,
  isMentor,
  isReviewMode = false,
  isGradingMode = false,
  previousAnswers = {},
  previousScores = {},
  onSaveGrades,
}: EssayQuizProps) {
  const isReadOnly = isAdmin || isReviewMode;

  const sortedQuestions = useMemo(() => {
    if (!questions) return [];
    return [...questions].sort(
      (a, b) => (a.order_index || 0) - (b.order_index || 0),
    );
  }, [questions]);

  const [answers, setAnswers] = useState<
    Record<string, string>
  >({});
  const [grades, setGrades] = useState<Record<string, number>>(
    previousScores ?? {},
  );
  const [showConfirm, setShowConfirm] = useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    msg: string;
    variant: "error" | "warning" | "success" | "info";
  } | null>(null);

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
    if (
      previousAnswers &&
      Object.keys(previousAnswers).length > 0
    ) {
      setAnswers(previousAnswers);
    }
  }, [previousAnswers]);

  useEffect(() => {
    if (
      previousScores &&
      Object.keys(previousScores).length > 0
    ) {
      setGrades(previousScores);
    }
  }, [previousScores]);

  const handleInputChange = (
    questionId: string,
    value: string,
  ) => {
    if (isReadOnly || isGradingMode || isMentor) return;
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleGradeChange = (
    questionId: string,
    value: string,
    maxScore: number,
  ) => {
    // 🔥 FIX 1: Blokir perubahan state nilai jika user masuk sebagai Admin
    if ((!isGradingMode && !isMentor) || isAdmin) return;
    let num = parseInt(value) || 0;
    if (num > maxScore) num = maxScore;
    if (num < 0) num = 0;
    setGrades((prev) => ({ ...prev, [questionId]: num }));
  };

  // fix: kalau grading mode panggil onSaveGrades, bukan tampilkan alert
  const handleSubmitAction = () => {
    if (isAdmin) return;
    if (isGradingMode && onSaveGrades) {
      onSaveGrades(grades);
    } else {
      onSubmit(answers);
    }
    setShowConfirm(false);
  };

  return (
    <div className="flex flex-col h-full space-y-6 text-left font-medium">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 z-[999] w-full max-w-md px-4 pointer-events-none">
        <AnimatePresence mode="wait">
          {alertConfig && (
            <div className="pointer-events-auto shadow-2xl mt-4">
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

      <div className="flex justify-between items-center bg-card p-4 rounded-2xl border-2 border-border shadow-sm">
        <Button
          variant="ghost"
          onClick={onBack}
          className="gap-2"
        >
          <ChevronLeft className="w-5 h-5" />
          {isReviewMode || isGradingMode
            ? "Back"
            : "Finish later"}
        </Button>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-[10px] font-semibold text-muted-foreground tracking-widest leading-none mb-1">
              {isGradingMode
                ? "Mentor grading"
                : isReviewMode
                  ? "Review mode"
                  : "Your progress"}
            </p>
            <p className="text-sm font-semibold text-slate-800">
              <span className="text-primary">
                {isGradingMode
                  ? Object.keys(grades).length
                  : Object.values(answers).filter(
                      (v) => v?.trim() && v !== "<p><br></p>",
                    ).length}
              </span>{" "}
              / {questions?.length || 0}{" "}
              {isGradingMode ? "Graded" : "Answered"}
            </p>
          </div>

          <Button
            onClick={() => setShowConfirm(true)}
            variant="primary"
            size="lg"
            className="gap-2 font-semibold text-xs tracking-widest"
            /* 🔥 FIX 2: Tombol dinonaktifkan total (disabled) jika diakses oleh Admin */
            disabled={isAdmin || isReviewMode}
          >
            {isReviewMode
              ? "Submitted"
              : isGradingMode
                ? "Submit grades"
                : "Submit assessment"}
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 items-start">
        <div className="col-span-12 lg:col-span-9 space-y-8">
          {sortedQuestions.map((q, index) => {
            const qId = q.essay_ques_id?.toString();
            const studentAnswer =
              isGradingMode || isReadOnly
                ? previousAnswers[qId] || ""
                : answers[qId] || "";
            const mentorGrade =
              grades[qId] ?? previousScores[qId] ?? 0;

            return (
              <div
                key={qId}
                id={`question-${qId}`}
                className="flex gap-6 items-start group"
              >
                <div className="w-32 shrink-0 sticky top-6">
                  <div className="bg-card border-2 border-border rounded-2xl overflow-hidden shadow-sm transition-all group-hover:border-primary/50">
                    <div className="px-3 py-2 bg-primary text-white text-[10px] font-semibold text-center">
                      Question {index + 1}
                    </div>
                    <div className="p-4 text-[10px] text-muted-foreground text-center font-semibold space-y-2">
                      <p
                        className={
                          studentAnswer.length > 5
                            ? "text-primary"
                            : "text-rose-500"
                        }
                      >
                        {studentAnswer.length > 5
                          ? "Completed"
                          : "Incomplete"}
                      </p>
                      <div className="h-px bg-border w-full" />
                      <p className="text-slate-800">
                        {q.max_score} pts max
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 bg-card border-2 border-border rounded-3xl p-10 shadow-sm transition-all group-hover:shadow-md">
                  <div className="mb-8">
                    <ReactQuill
                      theme="bubble"
                      value={q.question_text || ""}
                      readOnly={true}
                      modules={{ toolbar: false }}
                      className="font-sans font-semibold text-xl text-slate-800 leading-relaxed
                        [&_.ql-container]:border-none
                        [&_.ql-container]:border-0
                        [&_.ql-container]:outline-none
                        [&_.ql-container]:shadow-none
                        [&_.ql-container]:bg-transparent
                        [&_.ql-editor]:p-0
                        [&_.ql-editor]:min-h-0
                        [&_.ql-editor]:outline-none
                        [&_.ql-editor]:bg-transparent
                        [&_.ql-tooltip]:hidden"
                    />
                    <div className="mt-6 h-px bg-gradient-to-r from-slate-200 via-slate-100 to-transparent" />
                  </div>

                  <div className="space-y-6">
                    <div className="rounded-2xl overflow-hidden border-2 border-slate-100 transition-all focus-within:border-primary">
                      <ReactQuill
                        theme="snow"
                        value={studentAnswer}
                        onChange={(val) =>
                          handleInputChange(qId, val)
                        }
                        readOnly={
                          isReadOnly ||
                          isGradingMode ||
                          isMentor
                        }
                        placeholder={
                          isReviewMode
                            ? "No answer provided."
                            : "Type your detailed answer here..."
                        }
                        modules={{
                          toolbar:
                            !isReadOnly &&
                            !isGradingMode &&
                            !isMentor
                              ? [
                                  [
                                    {
                                      header: [1, 2, 3, false],
                                    },
                                  ],
                                  [
                                    "bold",
                                    "italic",
                                    "underline",
                                    "strike",
                                  ],
                                  [
                                    { list: "ordered" },
                                    { list: "bullet" },
                                  ],
                                  ["blockquote", "code-block"],
                                  [
                                    { color: [] },
                                    { background: [] },
                                  ],
                                  ["link", "image"],
                                  ["clean"],
                                ]
                              : false,
                        }}
                        className={
                          isReadOnly ||
                          isGradingMode ||
                          isMentor
                            ? "read-only-quill bg-slate-50/50"
                            : ""
                        }
                      />
                    </div>

                    {(isGradingMode ||
                      isReviewMode ||
                      isMentor ||
                      isAdmin) && (
                      <div className="p-6 bg-emerald-50/50 border-2 border-dashed border-emerald-200 rounded-2xl flex items-center justify-between animate-in zoom-in-95">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-primary text-white rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20">
                            <Trophy className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold text-primary tracking-widest leading-none mb-1">
                              {isReviewMode || isAdmin
                                ? "Score result"
                                : "Assign grade"}
                            </p>
                            <p className="text-xs text-slate-500 font-medium">
                              Points: 0 - {q.max_score}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <input
                            type="number"
                            value={mentorGrade}
                            disabled={
                              (!isGradingMode && !isMentor) ||
                              isAdmin
                            }
                            onChange={(e) =>
                              handleGradeChange(
                                qId,
                                e.target.value,
                                q.max_score,
                              )
                            }
                            className={`w-24 p-3 border-2 rounded-xl text-center text-xl font-semibold outline-none transition-all
          ${
            (isGradingMode || isMentor) && !isAdmin
              ? "border-primary bg-white focus:ring-4 focus:ring-primary/10"
              : "border-transparent bg-transparent text-primary opacity-60 cursor-not-allowed"
          }`}
                          />
                          <span className="font-semibold text-slate-400">
                            / {q.max_score}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden lg:block lg:col-span-3 sticky top-6">
          <div className="bg-card border-2 border-border rounded-2xl p-8 shadow-sm space-y-6">
            <h4 className="text-[10px] font-semibold text-muted-foreground tracking-[0.2em]">
              Quiz map
            </h4>
            <div className="grid grid-cols-4 gap-3">
              {sortedQuestions.map((q, i) => {
                const qId = q.essay_ques_id?.toString();
                const currentAns =
                  answers[qId] || previousAnswers[qId] || "";
                const hasAnswer =
                  currentAns &&
                  currentAns !== "<p><br></p>" &&
                  currentAns.length > 10;

                return (
                  <a
                    key={qId}
                    href={`#question-${qId}`}
                    className={`aspect-square rounded-xl flex items-center justify-center text-xs font-semibold border-2 transition-all hover:scale-110
                      ${
                        hasAnswer
                          ? "bg-primary border-primary text-white shadow-lg shadow-primary/20"
                          : "bg-muted border-border text-muted-foreground"
                      }`}
                  >
                    {i + 1}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {showConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-center">
          <div className="bg-card rounded-3xl p-10 max-w-sm w-full shadow-2xl border-2 border-border space-y-8 animate-in zoom-in-95">
            <div className="mx-auto w-20 h-20 bg-primary/10 rounded-3xl rotate-12 flex items-center justify-center text-primary">
              <HelpCircle className="w-12 h-12 -rotate-12" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-semibold tracking-tight text-slate-800">
                {isGradingMode
                  ? "Finalize score?"
                  : "Submit answers?"}
              </h3>
              <p className="text-muted-foreground text-sm font-medium">
                {isGradingMode
                  ? "Confirming will update the student's record."
                  : "Submit your work for evaluation."}
              </p>
            </div>
            <div className="flex flex-col gap-3 pt-2">
              <Button
                variant="primary"
                onClick={handleSubmitAction}
                className="w-full py-7 rounded-2xl text-lg font-semibold bg-emerald-600 hover:bg-emerald-700 shadow-xl shadow-emerald-500/20"
              >
                {isGradingMode ? "Confirm" : "Yes, submit"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowConfirm(false)}
                className="w-full py-4 text-slate-400 font-semibold text-[10px] tracking-widest"
              >
                Go back
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}