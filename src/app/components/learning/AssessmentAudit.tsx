import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import {
  ChevronLeft,
  Search,
  ArrowUpRight,
  Users,
  ShieldCheck,
  Download,
  ExternalLink,
  Save,
  X,
  FileText,
  Trophy,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "../Button";
import { McqQuizInterface } from "../McqQuizInterface";
import { EssayQuizInterface } from "../EssayQuizInterface";

export default function AssessmentAudit() {
  const { assessmentId } = useParams<{
    assessmentId: string;
  }>();
  const navigate = useNavigate();

  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState<string>("");
  const [minScore, setMinScore] = useState<number>(70);
  const [userRole, setUserRole] = useState<string>("");

  // Submission scoring
  const [scoringId, setScoringId] = useState<
    number | string | null
  >(null);
  const [scoreValue, setScoreValue] = useState<number>(0);
  const [feedback, setFeedback] = useState("");

  // MCQ review mode
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewData, setReviewData] = useState<{
    questions: any[];
    answers: any;
  }>({ questions: [], answers: {} });

  // Essay grading mode
  const [isGradingEssay, setIsGradingEssay] = useState(false);
  const [selectedSubmission, setSelectedSubmission] =
    useState<any>(null);
  const [essayReviewData, setEssayReviewData] = useState<{
    questions: any[];
    answers: any;
    previousScores?: any;
  }>({ questions: [], answers: {} });

  // Floating alert
  const [alert, setAlert] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  useEffect(() => {
    if (assessmentId) fetchInitialData();
  }, [assessmentId]);

  useEffect(() => {
    if (alert) {
      const timer = setTimeout(() => setAlert(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [alert]);

  async function fetchInitialData() {
    try {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: userData } = await supabase
          .from("users")
          .select("*, roles(role_name)")
          .eq("user_id", user.id)
          .single();
        setUserRole(userData?.roles?.role_name || "");
      }

      const { data: assData } = await supabase
        .from("assessments")
        .select("category, min_score")
        .eq("assessment_id", Number(assessmentId))
        .single();

      const currentCategory =
        assData?.category?.toLowerCase() || "quiz";
      setCategory(currentCategory);
      setMinScore(assData?.min_score || 70);

      // ── SUBMISSION ──────────────────────────────────────────────
      if (currentCategory === "submission") {
        const { data, error } = await supabase
          .from("submissions")
          .select(`*, users:user_id (name, email)`)
          .eq("assessment_id", Number(assessmentId))
          .order("submitted_at", { ascending: false });
        if (error) throw error;
        setSubmissions(data || []);

        // ── ESSAY ────────────────────────────────────────────────────
      } else if (currentCategory === "essay") {
        const { data, error } = await supabase
          .from("essay_answers")
          .select(
            `user_id, assessment_id, score, status, created_at, essay_ques_id, users:user_id (name, email)`,
          )
          .eq("assessment_id", Number(assessmentId))
          .order("created_at", { ascending: false });
        if (error) throw error;

        // Satu baris per user, skor dijumlah dari jawaban unik terakhir
        const grouped = (data || []).reduce(
          (acc: any[], current) => {
            if (
              !acc.find(
                (item) => item.user_id === current.user_id,
              )
            ) {
              const userAnswers = data!.filter(
                (d) => d.user_id === current.user_id,
              );
              const uniqueQ: any[] = [];
              const seenQ = new Set();
              for (const ua of userAnswers) {
                if (!seenQ.has(ua.essay_ques_id)) {
                  seenQ.add(ua.essay_ques_id);
                  uniqueQ.push(ua);
                }
              }
              const totalScore = uniqueQ.reduce(
                (sum, q) => sum + (q.score || 0),
                0,
              );
              const allGraded = uniqueQ.every(
                (q) => q.status === "graded",
              );
              acc.push({
                ...current,
                score: totalScore,
                status: allGraded ? "graded" : "pending",
                latestAnswers: uniqueQ,
              });
            }
            return acc;
          },
          [],
        );
        setSubmissions(grouped);

        // ── MULTIPLE CHOICE ──────────────────────────────────────────
      } else {
        const { data, error } = await supabase
          .from("quiz_attempts")
          .select(`*, users:user_id (name, email)`)
          .eq("assessment_id", Number(assessmentId))
          .order("created_at", { ascending: false });
        if (error) throw error;

        // Hanya attempt terakhir per user
        const latestOnly = (data || []).reduce(
          (acc: any[], current) => {
            if (
              !acc.find(
                (item) => item.user_id === current.user_id,
              )
            )
              acc.push(current);
            return acc;
          },
          [],
        );
        setSubmissions(latestOnly);
      }
    } catch (err) {
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  }

  // ── Open audit: MCQ → inline review, Essay → halaman EssayQuizInterface ──
  async function handleOpenAudit(sub: any) {
    try {
      setLoading(true);

      if (category === "essay") {
        const { data: qData } = await supabase
          .from("essay_questions")
          .select("*")
          .eq("assessment_id", Number(assessmentId))
          .order("order_index", { ascending: true });

        const { data: aData } = await supabase
          .from("essay_answers")
          .select("*")
          .eq("assessment_id", Number(assessmentId))
          .eq("user_id", sub.user_id);

        // Jawaban & skor paling baru per soal
        const sorted = (aData || []).sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime(),
        );
        const answerMap: Record<string, string> = {};
        const scoreMap: Record<string, number> = {};
        sorted.forEach((ans) => {
          if (!answerMap[ans.essay_ques_id]) {
            answerMap[ans.essay_ques_id] = ans.answer_content;
            scoreMap[ans.essay_ques_id] = ans.score || 0;
          }
        });

        setEssayReviewData({
          questions: qData || [],
          answers: answerMap,
          previousScores: scoreMap,
        });
        setSelectedSubmission(sub);
        setIsGradingEssay(true);
      } else {
        // MCQ
        const { data: qData } = await supabase
          .from("questions")
          .select("*")
          .eq("assessment_id", Number(assessmentId));
        setReviewData({
          questions: qData || [],
          answers: sub.answers || {},
        });
        setIsReviewing(true);
      }
    } catch (err) {
      setAlert({
        type: "error",
        msg: "Failed to load audit data.",
      });
    } finally {
      setLoading(false);
    }
  }

  // ── Save essay grades ────────────────────────────────────────────────────
  async function handleSaveEssayGrades(
    grades: Record<string, number>,
  ) {
    try {
      setLoading(true);
      const aid = Number(assessmentId);
      const uid = selectedSubmission.user_id;

      for (const [qId, score] of Object.entries(grades)) {
        await supabase
          .from("essay_answers")
          .update({ score, status: "graded" })
          .eq("user_id", uid)
          .eq("assessment_id", aid)
          .eq("essay_ques_id", Number(qId));
      }

      const totalScore = Object.values(grades).reduce(
        (a, b) => a + b,
        0,
      );
      const isPassed = totalScore >= minScore;

      await supabase.from("user_content_progress").upsert(
        {
          user_id: uid,
          assessment_id: aid,
          is_completed: isPassed,
          completed_at: isPassed
            ? new Date().toISOString()
            : null,
        },
        { onConflict: "user_id,assessment_id" },
      );

      setAlert({
        type: "success",
        msg: "Essay grades saved successfully.",
      });
      setIsGradingEssay(false);
      fetchInitialData();
    } catch (err) {
      setAlert({
        type: "error",
        msg: "Failed to save essay scores.",
      });
    } finally {
      setLoading(false);
    }
  }

  // ── Save submission score (mentor only) ─────────────────────────────────
  async function handleSaveScore(sub: any) {
    try {
      setLoading(true);

      const { data: assData } = await supabase
        .from("assessments")
        .select("course_id")
        .eq("assessment_id", Number(assessmentId))
        .single();

      await supabase
        .from("submissions")
        .update({
          score: scoreValue,
          mentor_feedback: feedback,
          status: "graded",
        })
        .eq("subm_id", sub.subm_id);

      const isPassed = scoreValue >= minScore;
      await supabase.from("user_content_progress").upsert(
        {
          user_id: sub.user_id,
          course_id: assData?.course_id,
          assessment_id: Number(assessmentId),
          is_completed: isPassed,
          completed_at: isPassed
            ? new Date().toISOString()
            : null,
        },
        { onConflict: "user_id,assessment_id" },
      );

      setAlert({
        type: "success",
        msg: "Score saved successfully.",
      });
      setScoringId(null);
      fetchInitialData();
    } catch (err: any) {
      setAlert({ type: "error", msg: err.message });
    } finally {
      setLoading(false);
    }
  }

  const filteredData = submissions.filter(
    (s) =>
      s.users?.name
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      s.users?.email
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()),
  );

  const isMentor = userRole.toLowerCase().trim() === "mentor";

  // ── Essay grading page (full-screen, menggantikan halaman audit) ─────────
  if (isGradingEssay) {
    const isMentorRole =
      userRole.toLowerCase().trim() === "mentor";
    const isAdminRole =
      userRole.toLowerCase().trim() === "admin";
    return (
      <div className="p-8 bg-slate-50 min-h-screen">
        <EssayQuizInterface
          questions={essayReviewData.questions}
          onBack={() => setIsGradingEssay(false)}
          onSubmit={() => {}}
          isAdmin={isAdminRole}
          isMentor={isMentorRole}
          isGradingMode={isMentorRole}
          previousAnswers={essayReviewData.answers}
          previousScores={essayReviewData.previousScores}
          onSaveGrades={
            isMentorRole ? handleSaveEssayGrades : undefined
          }
        />
      </div>
    );
  }

  // ── MCQ review page (full-screen, menggantikan halaman audit) ────────────
  if (isReviewing) {
    return (
      <div className="p-8 bg-slate-50 min-h-screen">
        <McqQuizInterface
          questions={reviewData.questions}
          onBack={() => setIsReviewing(false)}
          onSubmit={() => setIsReviewing(false)}
          isReviewMode={true}
          isAdmin={true}
          previousAnswers={reviewData.answers}
        />
      </div>
    );
  }

  // ── Main audit table ─────────────────────────────────────────────────────
  return (
    <div className="p-8 relative">
      {/* Floating alert */}
      {alert && (
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-top-full duration-300">
          <div
            className={`flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl border-2 ${
              alert.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            {alert.type === "success" ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <p className="font-semibold text-sm tracking-tight">
              {alert.msg}
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-5 mb-8">
        <Button
          variant="outline"
          onClick={() => navigate(-1)}
          className="h-12 w-12 rounded-2xl border-2 border-slate-200 bg-white p-0 shadow-sm hover:border-slate-400 hover:bg-slate-50 active:scale-90"
        >
          <ChevronLeft className="w-6 h-6 text-slate-600" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-semibold tracking-tighter text-slate-800">
            Assessment Audit
          </h1>
          <p className="text-sm text-muted-foreground font-medium capitalize">
            Monitoring{" "}
            <span className="font-bold text-primary">
              {category === "submission"
                ? "Project Submission"
                : category === "essay"
                  ? "Essay"
                  : "Multiple Choice"}
            </span>{" "}
            results
          </p>
        </div>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search participant..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-card border-2 border-border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold text-slate-400 tracking-widest mb-1">
                Total Participants
              </p>
              <p className="text-3xl font-bold text-primary">
                {submissions.length}
              </p>
            </div>
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-primary" />
            </div>
          </div>
        </div>
        <div className="bg-card border-2 border-border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold text-slate-400 tracking-widest mb-1">
                {category === "submission"
                  ? "Graded & Passed"
                  : "Passed Students"}
              </p>
              <p className="text-3xl font-bold text-emerald-600">
                {category === "submission"
                  ? submissions.filter(
                      (s) =>
                        s.status === "graded" &&
                        s.score >= minScore,
                    ).length
                  : category === "essay"
                    ? submissions.filter(
                        (s) =>
                          s.status === "graded" &&
                          s.score >= minScore,
                      ).length
                    : submissions.filter((s) => s.is_passed)
                        .length}
              </p>
            </div>
            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border-2 border-border rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b-2 border-border">
            <tr className="text-[10px] font-semibold tracking-widest text-slate-400">
              <th className="px-6 py-5">Participant</th>

              {/* Kolom Work hanya untuk submission */}
              {category === "submission" && (
                <th className="px-6 py-5 text-center">Work</th>
              )}

              <th className="px-6 py-5 text-center">Score</th>
              <th className="px-6 py-5 text-center">Status</th>
              <th className="px-6 py-5 text-center">Date</th>
              <th className="px-6 py-5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            =
            {loading ? (
              <tr>
                <td
                  colSpan={category === "submission" ? 6 : 5}
                  className="px-6 py-12 text-center text-sm text-slate-400 animate-pulse"
                >
                  Loading data...
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td
                  colSpan={category === "submission" ? 6 : 5}
                  className="px-6 py-12 text-center text-[10px] text-slate-400 uppercase tracking-widest"
                >
                  No records found
                </td>
              </tr>
            ) : (
              filteredData.map((sub, idx) => {
                // Status passed berbeda per kategori
                const isPassed =
                  category === "multiple choice"
                    ? sub.is_passed
                    : sub.status === "graded" &&
                      sub.score >= minScore;

                const isPending =
                  category !== "multiple choice" &&
                  sub.status !== "graded";

                return (
                  <tr
                    key={`${sub.user_id}-${sub.subm_id || sub.attempt_id || idx}`}
                    className="hover:bg-slate-50/50 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-800 text-sm">
                        {sub.users?.name || "Anonymous"}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium">
                        {sub.users?.email}
                      </p>
                    </td>

                    {/* ── Kolom Work: link file/URL, hanya submission ── */}
                    {category === "submission" && (
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          {sub.file_url && (
                            <a // 🔥 FIX: Mengembalikan tag pembuka <a> yang hilang
                              href={sub.file_url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:scale-110 transition-transform"
                              title="Download file"
                            >
                              <Download size={14} />
                            </a>
                          )}
                          {sub.answer_text && (
                            <a // 🔥 FIX: Mengembalikan tag pembuka <a> yang hilang
                              href={
                                sub.answer_text.startsWith(
                                  "http",
                                )
                                  ? sub.answer_text
                                  : `https://${sub.answer_text}`
                              }
                              target="_blank"
                              rel="noreferrer"
                              className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:scale-110 transition-transform"
                              title="Open link"
                            >
                              <ExternalLink size={14} />
                            </a>
                          )}
                          {!sub.file_url &&
                            !sub.answer_text && (
                              <span className="text-[10px] text-slate-300">
                                —
                              </span>
                            )}
                        </div>
                      </td>
                    )}

                    <td className="px-6 py-4 text-center font-bold text-slate-800">
                      {sub.score ?? "-"}
                    </td>

                    <td className="px-6 py-4 text-center">
                      <span
                        className={`px-3 py-1 rounded-full text-[9px] font-semibold border ${
                          isPassed
                            ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                            : isPending
                              ? "bg-amber-50 text-amber-600 border-amber-100"
                              : "bg-red-50 text-red-600 border-red-100"
                        }`}
                      >
                        {isPassed
                          ? "Passed"
                          : isPending
                            ? "Pending"
                            : "Failed"}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-center text-[10px] text-slate-400 font-medium uppercase">
                      {new Date(
                        sub.submitted_at || sub.created_at,
                      ).toLocaleDateString("en-US", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    <td className="px-6 py-4 text-right">
                      {category === "submission" ? (
                        // Submission: Set Score (mentor only)
                        <Button
                          variant="ghost"
                          onClick={() => {
                            if (!isMentor)
                              return setAlert({
                                type: "error",
                                msg: "Action restricted to Mentors only.",
                              });
                            setScoringId(sub.subm_id);
                            setScoreValue(sub.score || 0);
                            setFeedback(
                              sub.mentor_feedback || "",
                            );
                          }}
                          className={`text-[10px] font-semibold gap-1 rounded-xl ${
                            isMentor
                              ? "text-primary hover:bg-primary/5"
                              : "text-slate-300 cursor-not-allowed"
                          }`}
                        >
                          <Trophy size={14} />
                          Set Score
                        </Button>
                      ) : (
                        // MCQ / Essay: arahkan ke halaman detail
                        <Button
                          variant="ghost"
                          onClick={() => handleOpenAudit(sub)}
                          className="text-primary text-[10px] font-semibold gap-1 hover:bg-primary/5 rounded-xl"
                        >
                          <ArrowUpRight size={14} />
                          {category === "essay"
                            ? "Grade Essay"
                            : "View Detail"}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Set Score — hanya submission */}
      {scoringId !== null &&
        category === "submission" &&
        isMentor && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white border-2 border-border w-full max-w-lg rounded-[2.5rem] p-10 shadow-2xl animate-in zoom-in-95">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-semibold tracking-tighter text-slate-800">
                  Set Score
                </h2>
                <button
                  onClick={() => setScoringId(null)}
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-semibold text-slate-400 tracking-widest block mb-3">
                    Final Score (0–100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={scoreValue}
                    onChange={(e) =>
                      setScoreValue(Number(e.target.value))
                    }
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-semibold text-2xl text-primary outline-none focus:border-primary transition-all"
                  />
                  <p className="text-[9px] text-slate-400 mt-2">
                    Minimum passing score: {minScore}
                  </p>
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-400 tracking-widest block mb-3">
                    Mentor Feedback
                  </label>
                  <textarea
                    rows={4}
                    value={feedback}
                    onChange={(e) =>
                      setFeedback(e.target.value)
                    }
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-3 text-sm outline-none focus:border-primary resize-none transition-all"
                    placeholder="Write feedback for the student..."
                  />
                </div>
                <div className="flex gap-4">
                  <Button
                    onClick={() => setScoringId(null)}
                    variant="outline"
                    className="flex-1 py-6 rounded-2xl font-semibold text-xs tracking-widest"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      const subData = submissions.find(
                        (s) => s.subm_id === scoringId,
                      );
                      if (subData) handleSaveScore(subData);
                    }}
                    className="flex-1 py-6 rounded-2xl bg-primary text-white font-semibold text-xs tracking-widest shadow-xl shadow-primary/20"
                  >
                    <Save className="w-4 h-4 mr-2" /> Save
                    Result
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}