import { useState, useEffect, useMemo } from"react";
import {
  ChevronLeft,
  Send,
  HelpCircle,
  CheckCircle2,
  XCircle,
} from"lucide-react";
import { Button } from"./Button";
import { Alert } from"/src/app/components/ui/Alert";
import { AnimatePresence } from"motion/react";

interface QuizViewerProps {
  questions: any[];
  onBack: () => void;
  onSubmit: (answers: Record<string, string>) => void;
  isAdmin?: boolean;
  isMentor?: boolean;
  isReviewMode?: boolean;
  previousAnswers?: Record<string, string>;
}

export function McqQuizInterface({
  questions,
  onBack,
  onSubmit,
  isAdmin,
  isMentor,
  isReviewMode = false, // 🔥 FIX: Ganti dari reviewMode ke isReviewMode
  previousAnswers = {},
}: QuizViewerProps) {
  const isReadOnly = isAdmin || isMentor || isReviewMode;

  // 1. LOGIC SHUFFLE (Mesin pengacak)
  // useMemo dipake biar urutan soal gak ganti-ganti pas re-render, cuma pas komponen pertama muncul
  const shuffledQuestions = useMemo(() => {
    if (isReviewMode || !questions) return questions;
    return [...questions].sort(() => Math.random() - 0.5);
  }, [questions, isReviewMode]);

  const [answers, setAnswers] = useState<
    Record<string, string>
  >(isReviewMode ? previousAnswers : {});
  const [showConfirm, setShowConfirm] = useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    msg: string;
    variant:"error" |"warning" |"success" |"info";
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

  const handleSelect = (
    questionId: string,
    optionId: string,
  ) => {
    if (isReadOnly) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleSubmitQuiz = () => {
    if (isReadOnly) {
      setAlertConfig({
        msg:"Preview Mode: Admin & Mentor are not allowed to submit quizzes.",
        variant:"info",
      });
      setShowConfirm(false);
      return;
    }
    onSubmit(answers);
    setShowConfirm(false);
    window.history.back();
  };

  return (
    <div className="flex flex-col h-full space-y-6">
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

      {/* Header Quiz */}
      <div className="flex justify-between items-center bg-card p-4 rounded-2xl border-2 border-border shadow-sm">
        <Button
          variant="ghost"
          onClick={onBack}
          className={`gap-2 ${!isReadOnly && !isReviewMode ?"opacity-50 cursor-not-allowed" :""}`}
          disabled={!isReadOnly && !isReviewMode}
        >
          <ChevronLeft className="w-5 h-5" />
          {!isReadOnly && !isReviewMode
            ?"Finish to Go Back"
            :"Back"}
        </Button>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-xs font-semibold text-muted-foreground tracking-wider">
              {isReviewMode
                ?"Review Mode"
                : isReadOnly
                  ?"Preview Mode"
                  :"Your Progress"}
            </p>
            <p className="text-sm font-semibold">
              <span className="text-primary">
                {Object.keys(answers).length}
              </span>{""}
              / {questions?.length || 0} Questions
            </p>
          </div>

          <Button
            onClick={() => setShowConfirm(true)}
            variant="primary"
            size="lg"
            className={`gap-2 ${isReadOnly || isReviewMode ?"opacity-50 cursor-not-allowed" :""}`}
            disabled={isReadOnly || isReviewMode}
          >
            {isReviewMode || isReadOnly
              ?"Submit Disabled"
              :"Submit Quiz"}
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 items-start">
        {/* Kolom Soal (Kiri) */}
        <div className="col-span-12 lg:col-span-9 space-y-6">
          {shuffledQuestions?.map((q, index) => {
            const manualOptions = [
              { id:"a", label:"A", text: q.opt_a },
              { id:"b", label:"B", text: q.opt_b },
              { id:"c", label:"C", text: q.opt_c },
              { id:"d", label:"D", text: q.opt_d },
            ].filter((opt) => opt.text);

            const qId = q.ques_id || index;
            const userAnswer = answers[q.ques_id];
            const isCorrect = userAnswer === q.correct_answer;

            return (
              <div
                key={qId}
                id={`question-${qId}`}
                className="flex gap-6 items-start group"
              >
                {/* Box Nomor Soal */}
                <div className="w-32 shrink-0 sticky top-6">
                  <div
                    className={`bg-card border-2 rounded-2xl overflow-hidden shadow-sm transition-all ${isReviewMode ? (isCorrect ?"border-green-500" :"border-destructive") :"border-border group-hover:border-primary/50"}`}
                  >
                    <div
                      className={`px-3 py-2 text-white text-xs font-semibold text-center tracking-tight ${isReviewMode ? (isCorrect ?"bg-green-600" :"bg-destructive") :"bg-primary"}`}
                    >
                      Question {index + 1}
                    </div>
                    <div className="p-4 text-xs text-muted-foreground space-y-2 text-center font-semibold">
                      <p
                        className={
                          userAnswer
                            ?"text-primary"
                            :"text-muted-foreground"
                        }
                      >
                        {isReviewMode
                          ? isCorrect
                            ?"✓ Correct"
                            :"✗ Incorrect"
                          : userAnswer
                            ?"✓ Answered"
                            :"Not answered"}
                      </p>
                      <div className="h-px bg-border w-full" />
                      <p>Points: 1.00</p>
                    </div>
                  </div>
                </div>

                {/* Box Isi Pertanyaan */}
                <div className="flex-1 bg-card border-2 border-border rounded-2xl p-10 shadow-sm transition-all group-hover:shadow-md">
                  <p className="font-semibold leading-relaxed mb-10 text-xl">
                    {q.question_text || q.text}
                  </p>

                  <div className="space-y-4">
                    {manualOptions.map((opt) => {
                      const isSelected = userAnswer === opt.id;
                      const isRight =
                        q.correct_answer === opt.id;

                      // Desain logic warna buat review mode
                      let stateClass =
"border-border hover:border-primary/30 bg-muted/30";
                      if (isReviewMode) {
                        if (isRight)
                          stateClass =
"border-green-500 bg-green-50 ring-4 ring-green-500/10";
                        else if (isSelected && !isRight)
                          stateClass =
"border-destructive bg-red-50 ring-4 ring-destructive/10";
                      } else if (isSelected) {
                        stateClass =
"border-primary bg-primary/5 ring-4 ring-primary/10";
                      }

                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center justify-between p-5 rounded-2xl border-2 transition-all ${stateClass} ${isReadOnly ?"cursor-default" :"cursor-pointer active:scale-[0.99]"}`}
                        >
                          <div className="flex items-center gap-5">
                            <input
                              type="radio"
                              name={`question-${q.ques_id}`}
                              checked={isSelected}
                              onChange={() =>
                                handleSelect(q.ques_id, opt.id)
                              }
                              className="sr-only"
                              disabled={isReadOnly}
                            />
                            <div
                              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all
                              ${isSelected ?"border-primary bg-primary shadow-lg shadow-primary/20" :"border-muted-foreground/30 bg-background"}`}
                            >
                              {isSelected && (
                                <div className="w-2.5 h-2.5 rounded-full bg-white" />
                              )}
                            </div>
                            <span className="font-semibold text-base">
                              <span className="text-primary mr-2">
                                {opt.label}.
                              </span>
                              {opt.text}
                            </span>
                          </div>

                          {/* Icon tambahan buat review mode */}
                          {isReviewMode && (
                            <div className="shrink-0">
                              {isRight && (
                                <CheckCircle2 className="w-6 h-6 text-green-500" />
                              )}
                              {isSelected && !isRight && (
                                <XCircle className="w-6 h-6 text-destructive" />
                              )}
                            </div>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sidebar Navigasi Kanan */}
        <div className="hidden lg:block lg:col-span-3 sticky top-6">
          <div className="bg-card border-2 border-border rounded-2xl p-8 shadow-sm space-y-6">
            <h4 className="text-xs font-semibold text-muted-foreground tracking-wider">
              Quiz Navigation
            </h4>
            <div className="grid grid-cols-4 gap-3">
              {shuffledQuestions?.map((q, i) => {
                const isAns = answers[q.ques_id];
                const isRightNav =
                  answers[q.ques_id] === q.correct_answer;

                let navClass =
"bg-muted border-border text-muted-foreground";
                if (isReviewMode) {
                  navClass = isRightNav
                    ?"bg-green-600 border-green-600 text-white shadow-lg shadow-green-100"
                    :"bg-destructive border-destructive text-white shadow-lg shadow-red-100";
                } else if (isAns) {
                  navClass =
"bg-primary border-primary text-white shadow-lg shadow-primary/20";
                }

                return (
                  <a
                    href={`#question-${q.ques_id || i}`}
                    key={`nav-${q.ques_id || i}`}
                    className={`aspect-square rounded-xl flex items-center justify-center text-xs font-semibold border-2 transition-all hover:scale-105 ${navClass}`}
                  >
                    {i + 1}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card rounded-2xl p-10 max-w-sm w-full shadow-2xl border-2 border-border text-center space-y-8">
            <div className="mx-auto w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center text-primary">
              <HelpCircle className="w-12 h-12" />
            </div>

            <div className="space-y-3">
              <h3 className="text-2xl font-semibold tracking-tight">
                {isReviewMode
                  ?"Close Review?"
                  : isReadOnly
                    ?"Submit Preview?"
                    :"Finish Attempt?"}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {isReviewMode
                  ?"Selesai melihat pembahasan."
                  : isReadOnly
                    ?"Admin/Mentor hanya bisa melihat tampilan tanpa menyimpan progres."
                    : `Kamu sudah menjawab ${Object.keys(answers).length} soal. Yakin ingin mengirim jawaban sekarang?`}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                variant="primary"
                onClick={
                  isReviewMode || isReadOnly
                    ? () => {
                        setShowConfirm(false);
                        onBack();
                      }
                    : handleSubmitQuiz
                }
                className="w-full py-7 rounded-2xl text-lg font-semibold shadow-xl shadow-emerald-100 bg-emerald-600 hover:bg-emerald-700"
              >
                {isReviewMode
                  ?"Finish Review"
                  : isReadOnly
                    ?"Close Preview"
                    :"Yes, Submit Now"}
              </Button>

              {!isReadOnly && !isReviewMode && (
                <Button
                  variant="ghost"
                  onClick={() => setShowConfirm(false)}
                  className="w-full py-4 text-slate-400 font-semibold hover:text-slate-600"
                >
                  No, let me check again
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}