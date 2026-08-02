import { useState, useEffect } from"react";
import {
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  FileText,
  ExternalLink,
  Target,
  Trophy,
  Send,
  Upload,
  Check,
  Image as ImageIcon,
} from"lucide-react";

import { Button } from"./Button";
import { supabase } from"/src/utils/supabase-client";
import"react-quill/dist/quill.snow.css";

interface LearningViewerProps {
  lesson: any;
  onNext: () => void;
  onPrev: () => void;
  onStartQuiz: () => void;
  isAdmin?: boolean;
  isMentor?: boolean;
  isFirst: boolean;
  isLast: boolean;
  onProgressUpdate?: () => void; // TAMBAHKAN INI
}

export function LearningViewer({
  lesson,
  onNext,
  onPrev,
  onStartQuiz,
  isAdmin,
  isMentor,
  isFirst,
  isLast,
  onProgressUpdate, // TERIMA DI SINI
}: LearningViewerProps) {
  const isReadOnly = isAdmin || isMentor;
  const [isCompleted, setIsCompleted] = useState(false);

  const [showQuestions, setShowQuestions] = useState(false);
  const [questions, setQuestions] = useState<any[]>([]); // State untuk menampung soal

  // 🔥 LOGIKA VALIDASI PROJECT
  const isSubmission =
    lesson.category?.toLowerCase() ==="submission";
  const minScore = lesson.min_score || 70;
  const currentGrade =
    lesson.grade !== null && lesson.grade !== undefined
      ? Number(lesson.grade)
      : null;
  const isPassed =
    currentGrade !== null && currentGrade >= minScore;

  // 2. Tambahkan useEffect untuk ambil data soal dari Supabase saat masuk mode kuis
  useEffect(() => {
    async function fetchQuestions() {
      if (showQuestions && lesson?.assessment_id) {
        const { data, error } = await supabase
          .from("questions")
          .select("*, options (*)")
          .eq("assessment_id", lesson.assessment_id);

        if (!error) setQuestions(data || []);
      }
    }
    fetchQuestions();
  }, [showQuestions, lesson?.assessment_id]);

  // Sync status tiap lesson berubah
  useEffect(() => {
    async function checkInitialStatus() {
      if (isReadOnly || !lesson?.lesson_id) return;
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data } = await supabase
        .from("lesson_progress")
        .select("is_completed")
        .eq("lesson_id", lesson.lesson_id)
        .eq("user_id", user?.id)
        .maybeSingle();
      setIsCompleted(data?.is_completed || false);
    }
    checkInitialStatus();
  }, [lesson, isReadOnly]);

  const handleToggleComplete = async () => {
    if (isReadOnly || !lesson?.lesson_id) return;
    const newStatus = !isCompleted;

    // Optimistic Update (Update UI dulu biar cepet)
    setIsCompleted(newStatus);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { error } = await supabase
        .from("lesson_progress")
        .upsert(
          {
            lesson_id: lesson.lesson_id,
            user_id: user?.id,
            is_completed: newStatus,
            completed_at: newStatus
              ? new Date().toISOString()
              : null,
          },
          { onConflict:"lesson_id,user_id" },
        );

      if (error) throw error;

      // KUNCI: Panggil refresh progress di Parent (StudentLearningPage)
      if (onProgressUpdate) {
        onProgressUpdate();
      }
    } catch (err) {
      console.error("❌ Failed to save progress:", err);
      // Rollback jika error
      setIsCompleted(!newStatus);
    }
  };

  // 🔥 FUNGSI PROTEKSI TOMBOL NEXT
  const handleSafeNext = () => {
    if (!isReadOnly && isSubmission) {
      if (currentGrade === null) {
        alert(
"⚠️ Your project has not been assessed yet. Please wait for the mentor's grade before proceeding.",
        );
        return;
      }
      if (!isPassed) {
        alert(
          `⚠️ Your grade (${currentGrade}) is below the minimum required (${minScore}). Please resubmit.`,
        );
        return;
      }
    }
    onNext();
  };

  // Fungsi Embed URL
  const getEmbedUrl = (url: string) => {
    if (!url) return"";
    let embedUrl = url;
    if (url.includes("youtube.com/watch?v=")) {
      embedUrl = url.replace("watch?v=","embed/");
    } else if (url.includes("youtu.be/")) {
      const videoId = url.split("/").pop();
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
    } else if (
      url.includes("drive.google.com") &&
      url.includes("/view")
    ) {
      embedUrl = url.replace("/view","/preview");
    }
    return embedUrl;
  };

  if (!lesson) {
    return (
      <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 min-h-[600px] flex items-center justify-center">
        <p className="text-slate-500 animate-pulse text-sm font-semibold tracking-widest">
          Preparing content...
        </p>
      </div>
    );
  }

  const displayTitle = lesson.title ||"Untitled Content";
  const moduleTitle = lesson.sub_title ||"Learning Material";
  const contentType = String(
    lesson.content_type ||"",
  ).toLowerCase();
  const contentUrl = lesson.content_url ||"";
  const contentText = lesson.content_text ||"";
  const isAssessment =
    lesson.itemType ==="assessment" || !!lesson.assessment_id;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden p-8 space-y-6 h-[750px] flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-start shrink-0">
        <div className="space-y-1">
          <p className="text-[10px] font-semibold text-emerald-600 tracking-widest">
            {moduleTitle}
          </p>
          <h2 className="text-2xl font-semibold text-slate-800">
            {displayTitle}
          </h2>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={isReadOnly || (isSubmission && !isPassed)} // 🔥 Disable jika belum lulus project
          onClick={handleToggleComplete}
          className={`gap-2 shadow-sm transition-all border-2 ${
            isReadOnly
              ?"!bg-slate-300 !text-slate-500 !border-slate-300"
              : isCompleted
                ?"!bg-primary !text-white !border-primary shadow-lg shadow-primary/20"
                :"bg-white text-slate-600 border-slate-300 hover:border-primary hover:text-primary"
          }`}
        >
          <CheckCircle
            className={`w-4 h-4 transition-all ${isCompleted && !isReadOnly ?"scale-110 opacity-100" :"opacity-40"}`}
          />
          <span className="font-semibold text-xs tracking-tight">
            {isReadOnly
              ?"Preview Only"
              : isCompleted
                ?"Done"
                :"Mark as Done"}
          </span>
        </Button>
      </div>

      {/* Content Area */}
      <div className="w-full bg-slate-50 rounded-xl border border-slate-200 relative flex-1 overflow-y-auto min-h-0">
        {isAssessment ? (
          <div className="min-h-full flex items-center justify-center p-6">
            <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-8 animate-in fade-in zoom-in duration-500">
              {/* Grid Stats (Type, Category, dll) */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold text-slate-400 tracking-widest">
                    Type
                  </p>
                  <p className="text-sm font-semibold text-slate-700">
                    {lesson.type ||"Quiz"}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold text-slate-400 tracking-widest">
                    Category
                  </p>
                  <p className="text-sm font-semibold text-slate-700">
                    {lesson.category ||"General"}
                  </p>
                </div>
                <div className="space-y-1 text-center">
                  <p className="text-[10px] font-semibold text-slate-400 flex items-center justify-center gap-1 tracking-widest">
                    <Target className="w-3 h-3 text-red-500" />{""}
                    Min. Score
                  </p>
                  <p className="text-sm font-semibold text-red-600">
                    {lesson.min_score || 70}
                  </p>
                </div>
                <div className="space-y-1 text-center">
                  <p className="text-[10px] font-semibold text-slate-400 flex items-center justify-center gap-1 tracking-widest">
                    <Trophy className="w-3 h-3 text-amber-500" />{""}
                    Grade
                  </p>
                  <p
                    className={`text-sm font-semibold ${Number(lesson.grade) >= (lesson.min_score || 70) ?"text-emerald-600" :"text-slate-700"}`}
                  >
                    {lesson.grade ||"-"}
                  </p>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 text-center">
                <p className="text-sm font-semibold mb-2 text-slate-800">
                  Instructions:
                </p>
                <p className="text-slate-500 text-xs leading-relaxed">
                  {lesson.instructions ||
"Follow the guidelines carefully."}
                </p>
              </div>

              {/* LOGIKA SUBMISSION (Project) */}
              {lesson.category?.toLowerCase() ===
"submission" && (
                <div className="space-y-6 pt-6 border-t border-dashed border-slate-200 animate-in slide-in-from-top-4 duration-500">
                  <div className="text-center space-y-1">
                    <p className="text-[10px] font-semibold text-emerald-600 tracking-[0.2em] text-center">
                      Project Submission
                    </p>
                    <p className="text-xs text-slate-400">
                      Choose your preferred method to submit
                      your work
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {/* Opsi 1: File Upload */}
                    <div className="group relative">
                      <label className="flex flex-col items-center justify-center p-8 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] cursor-pointer hover:bg-white hover:border-primary transition-all duration-300">
                        <div className="w-14 h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                          <Upload className="w-6 h-6 text-primary" />
                        </div>
                        <div className="text-center">
                          <span className="block text-sm font-semibold text-slate-700">
                            Upload Documents or Archives
                          </span>
                          <span className="block text-[10px] text-slate-400 mt-1 font-medium tracking-tight">
                            PDF, Word, Images, ZIP, or RAR (Max
                            10MB)
                          </span>
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.doc,.docx,.zip,.rar,.png,.jpg,.jpeg"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file)
                              alert(`Selected: ${file.name}`);
                          }}
                        />
                      </label>
                    </div>

                    <div className="relative flex items-center">
                      <div className="flex-grow border-t border-slate-100"></div>
                      <span className="flex-shrink mx-4 text-[10px] font-semibold text-slate-300 tracking-widest">
                        OR
                      </span>
                      <div className="flex-grow border-t border-slate-100"></div>
                    </div>

                    {/* Opsi 2: Link Submission */}
                    <div className="space-y-3">
                      <div className="relative group">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-lg border border-slate-100 flex items-center justify-center shadow-sm">
                          <ExternalLink className="w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
                        </div>
                        <input
                          type="url"
                          placeholder="Paste your project link (GitHub, Drive, or Portfolio)"
                          className="w-full pl-16 pr-4 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl text-sm focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none transition-all"
                        />
                      </div>
                      <p className="text-[9px] text-slate-400 px-2">
                        *Make sure the link is accessible
                        (Public or Anyone with the link)
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ACTION BUTTON DENGAN LOGIKA AUTO DONE */}
              <Button
                variant="primary"
                disabled={
                  isReadOnly ||
                  Number(lesson.grade) >=
                    (lesson.min_score || 70)
                }
                onClick={() => {
                  if (
                    lesson.category?.toLowerCase() ===
"submission"
                  ) {
                    handleToggleComplete(); // Trigger mark as done manual untuk project
                    alert("🚀 Project submitted successfully!");
                  } else {
                    onStartQuiz(); // Pindah ke halaman assessment kuis
                  }
                }}
                className={`w-full py-4 gap-3 text-base font-semibold shadow-lg transition-all ${
                  Number(lesson.grade) >=
                  (lesson.min_score || 70)
                    ?"bg-emerald-500 hover:bg-emerald-500 cursor-default"
                    :"bg-amber-500 hover:bg-amber-600"
                } text-white`}
              >
                {isReadOnly ? (
"Admin Preview Mode"
                ) : Number(lesson.grade) >=
                  (lesson.min_score || 70) ? (
                  <>
                    <Check className="w-5 h-5" /> Completed &
                    Done
                  </>
                ) : lesson.category?.toLowerCase() ===
"submission" ? (
"Submit Assignment"
                ) : (
"Start Assessment"
                )}
                {!(
                  Number(lesson.grade) >=
                  (lesson.min_score || 70)
                ) && <ChevronRight className="w-5 h-5" />}
              </Button>
            </div>
          </div>
        ) : (
          <div className="h-full bg-white">
            {(contentType ==="video" ||
              contentUrl.includes("youtube.com") ||
              contentUrl.includes("youtu.be")) &&
            contentUrl ? (
              <div className="w-full h-full bg-black flex items-center justify-center">
                <iframe
                  src={getEmbedUrl(contentUrl)}
                  className="w-full h-full"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            ) : contentUrl.includes("drive.google.com") ||
              contentUrl.includes("docs.google.com") ? (
              <div className="flex flex-col items-center justify-center h-full p-10 text-center">
                <div className="bg-amber-50 p-8 rounded-[40px] shadow-inner mb-6">
                  <FileText className="w-16 h-16 text-amber-500" />
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2">
                  Document Available
                </h3>
                <p className="text-slate-400 text-sm mb-8 leading-relaxed max-w-sm">
                  This material is in document format. Open it
                  to start learning.
                </p>
                <Button
                  variant="primary"
                  className="gap-3 px-10 py-7 rounded-2xl bg-amber-500 text-white shadow-xl"
                  onClick={() =>
                    window.open(contentUrl,"_blank")
                  }
                >
                  Open Document{""}
                  <ExternalLink className="w-5 h-5" />
                </Button>
              </div>
            ) : contentText ? (
              <div
                className="p-12 prose max-w-none prose-slate h-full overflow-y-auto ql-editor"
                dangerouslySetInnerHTML={{
                  __html: contentText,
                }}
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-slate-50">
                <FileText className="w-12 h-12 text-slate-300 mb-4" />
                <p className="text-slate-400 font-medium">
                  Material content is empty.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Navigation Footer */}
      <div className="mt-6 flex justify-between shrink-0">
        <Button
          variant="ghost"
          onClick={onPrev}
          disabled={isFirst}
          className="gap-2 text-slate-500 font-semibold hover:bg-slate-100"
        >
          <ChevronLeft className="w-5 h-5" /> Previous
        </Button>
        <Button
          onClick={handleSafeNext} // 🔥 Gunakan fungsi proteksi
          className={`px-12 py-4 text-lg font-semibold rounded-2xl gap-2 transition-all ${
            isSubmission && !isPassed
              ?"bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
              :"bg-amber-500 hover:bg-amber-600 text-white shadow-lg"
          }`}
        >
          {isLast ?"Finish Course" :"Next"}{""}
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}