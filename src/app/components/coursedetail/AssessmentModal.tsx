import React, { useState, useEffect } from "react";
import {
  X,
  Save,
  HelpCircle,
  Plus,
  Trash2,
  Type,
  Trophy,
  ListOrdered,
  Target,
} from "lucide-react";
import { Button } from "../Button";
import { Input } from "../ui/Input";
import { Alert } from "../ui/Alert";
import { motion, AnimatePresence } from "motion/react";
import {
  publicApiCall,
  supabase,
} from "/src/utils/supabase-client";
import ReactQuill from "react-quill"; // 🔥 FIX: Pastikan di-import dengan benar
import "react-quill/dist/quill.snow.css";

const quillModules = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ["bold", "italic", "underline", "strike"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["blockquote", "code-block"],
    [{ color: [] }, { background: [] }],
    ["link", "image"],
    ["clean"],
  ],
};

// ─── WYSIWYG EDITOR COMPONENT USING REACT-QUILL ───────────────────────────
function WysiwygEditor({
  value,
  onChange,
  placeholder = "Write here...",
  minHeight = "120px",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}) {
  return (
    <div className="border-2 border-border rounded-xl overflow-hidden focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/5 transition-all">
      <ReactQuill
        theme="snow"
        value={value || ""}
        onChange={onChange}
        placeholder={placeholder}
        modules={quillModules}
        className="w-full bg-background border-none outline-none
          [&_.ql-toolbar]:border-none
          [&_.ql-toolbar]:border-b
          [&_.ql-toolbar]:border-border
          [&_.ql-container]:border-none
          [&_.ql-editor]:text-sm
          [&_.ql-editor]:text-slate-800"
        style={{ minHeight }}
      />
    </div>
  );
}

// ─── READ-ONLY HTML RENDERER ─────────────────────────────────────────────
export function WysiwygDisplay({
  html,
  className = "",
}: {
  html: string;
  className?: string;
}) {
  return (
    <div
      className={`prose prose-sm max-w-none text-sm leading-relaxed
        [&_h2]:text-base [&_h2]:font-semibold
        [&_h3]:text-sm [&_h3]:font-semibold
        [&_ul]:list-disc [&_ul]:pl-5
        [&_ol]:list-decimal [&_ol]:pl-5
        [&_pre]:bg-muted [&_pre]:px-2 [&_pre]:py-1 [&_pre]:rounded [&_pre]:text-xs [&_pre]:font-mono
        [&_blockquote]:border-l-4 [&_blockquote]:border-primary/30 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground
        [&_a]:text-primary [&_a]:underline
        [&_strong]:font-semibold
        [&_em]:italic
        ${className}`}
      dangerouslySetInnerHTML={{ __html: html || "" }}
    />
  );
}

// ─── MAIN MODAL ──────────────────────────────────────────────────────────
export function AssessmentModal({
  courseId,
  subId,
  onClose,
  onSuccess,
  editData,
}: any) {
  const [loading, setLoading] = useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    show: boolean;
    message: string;
    variant?: "success" | "error" | "warning" | "info";
  }>({ show: false, message: "", variant: "info" });

  const [formData, setFormData] = useState({
    title: "",
    instructions: "",
    min_score: 70,
    category: "Multiple Choice",
    assessment_type: "Quiz",
    questions: [
      {
        question_text: "",
        opt_a: "",
        opt_b: "",
        opt_c: "",
        opt_d: "",
        correct_answer: "a",
      },
    ],
    essay_questions: [
      {
        question_text: "",
        max_score: 10,
      },
    ],
  });

  useEffect(() => {
    if (editData) {
      setFormData((prev) => ({
        ...prev,
        title: editData.title || "",
        instructions: editData.instructions || "",
        min_score: editData.min_score || 70,
        category: editData.category || "Multiple Choice",
        assessment_type: editData.type || "Quiz",
      }));

      if (editData.assessment_id) {
        const tableName =
          editData.category === "Essay"
            ? "essay_questions"
            : "questions";
        supabase
          .from(tableName)
          .select("*")
          .eq("assessment_id", editData.assessment_id)
          .order(
            editData.category === "Essay"
              ? "essay_ques_id"
              : "ques_id",
            { ascending: true },
          )
          .then(({ data }) => {
            if (data && data.length > 0) {
              if (editData.category === "Essay") {
                setFormData((prev) => ({
                  ...prev,
                  essay_questions: data.map((q) => ({
                    essay_ques_id: q.essay_ques_id,
                    question_text: q.question_text || "",
                    max_score: q.max_score || 10,
                  })),
                }));
              } else {
                setFormData((prev) => ({
                  ...prev,
                  questions: data.map((q) => ({
                    ques_id: q.ques_id,
                    question_text: q.question_text || "",
                    opt_a: q.opt_a || "",
                    opt_b: q.opt_b || "",
                    opt_c: q.opt_c || "",
                    opt_d: q.opt_d || "",
                    correct_answer:
                      q.correct_answer?.toLowerCase() || "a",
                  })),
                }));
              }
            }
          });
      }
    }
  }, [editData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = editData
        ? `/admin/assessments/${editData.assessment_id}`
        : "/admin/assessments";
      const method = editData ? "PUT" : "POST";

      // Jangan kirim questions ke API — handle sendiri via Supabase
      const payload: any = {
        course_id: parseInt(courseId),
        sub_id: subId,
        title: formData.title,
        instructions: formData.instructions,
        min_score: formData.min_score,
        category: formData.category,
        type: formData.assessment_type,
      };

      const response = await publicApiCall(endpoint, {
        method,
        body: JSON.stringify(payload),
      });

      const finalAssessmentId =
        editData?.assessment_id || response.data?.assessment_id;

      if (!finalAssessmentId)
        throw new Error("Assessment ID not found");

      // ── MULTIPLE CHOICE ──────────────────────────────────────────
      if (formData.category === "Multiple Choice") {
        // Hapus semua soal lama dulu
        if (editData) {
          const { error: deleteError } = await supabase
            .from("questions")
            .delete()
            .eq("assessment_id", finalAssessmentId);

          if (deleteError)
            throw new Error(
              "Failed to delete old questions: " +
                deleteError.message,
            );
        }

        // Insert semua soal baru
        const questionsPayload = formData.questions.map(
          (q, idx) => ({
            assessment_id: finalAssessmentId,
            question_text: q.question_text,
            opt_a: q.opt_a,
            opt_b: q.opt_b,
            opt_c: q.opt_c,
            opt_d: q.opt_d,
            correct_answer: q.correct_answer,
          }),
        );

        const { error: insertError } = await supabase
          .from("questions")
          .insert(questionsPayload);

        if (insertError)
          throw new Error(
            "Failed to save questions: " + insertError.message,
          );
      }

      // ── ESSAY ────────────────────────────────────────────────────
      if (formData.category === "Essay") {
        if (editData) {
          await supabase
            .from("essay_questions")
            .delete()
            .eq("assessment_id", finalAssessmentId);
        }

        const essayPayload = formData.essay_questions.map(
          (q, idx) => ({
            assessment_id: finalAssessmentId,
            question_text: q.question_text,
            max_score: q.max_score,
            order_index: idx,
          }),
        );

        const { error: essayError } = await supabase
          .from("essay_questions")
          .insert(essayPayload);

        if (essayError)
          throw new Error(
            "Failed to save essay questions: " +
              essayError.message,
          );
      }

      setAlertConfig({
        variant: "success",
        show: true,
        message: "The assessment has been successfully saved!",
      });

      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (error: any) {
      setAlertConfig({
        show: true,
        message: error.message || "Failed to save data.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
      <AnimatePresence>
        {alertConfig.show && (
          <motion.div
            initial={{ opacity: 0, y: -100, x: "-50%" }}
            animate={{ opacity: 1, y: 40, x: "-50%" }}
            exit={{ opacity: 0, y: -100, x: "-50%" }}
            className="fixed top-0 left-1/2 z-[100] w-full max-w-md px-4"
          >
            <Alert
              variant={alertConfig.variant || "error"}
              onClose={() =>
                setAlertConfig({ ...alertConfig, show: false })
              }
            >
              {alertConfig.message}
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card rounded-2xl border-2 border-border w-full max-w-2xl flex flex-col shadow-2xl overflow-hidden max-h-[90vh]"
      >
        <div className="flex justify-between items-center p-6 border-b-2 border-border bg-card">
          <div className="flex items-center gap-3">
            <HelpCircle className="text-primary w-6 h-6" />
            <h2 className="text-xl font-semibold">
              {editData ? "Edit" : "Add"} Assessment
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-6 text-left custom-scrollbar"
        >
          <Input
            label="Assessment Title"
            placeholder="title"
            icon={Type}
            required
            value={formData.title}
            onChange={(e) =>
              setFormData({
                ...formData,
                title: e.target.value,
              })
            }
          />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-foreground">
                Type
              </label>
              <select
                className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
                value={formData.assessment_type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    assessment_type: e.target.value,
                  })
                }
              >
                <option value="Quiz">Quiz</option>
                <option value="Final project">
                  Final Project
                </option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-foreground">
                Format
              </label>
              <select
                className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
                value={formData.category}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    category: e.target.value,
                  })
                }
              >
                <option value="Multiple Choice">
                  Multiple Choice
                </option>
                <option value="Essay">Essay</option>
                <option value="Submission">Submission</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-foreground">
              Instructions
            </label>
            <WysiwygEditor
              value={formData.instructions}
              onChange={(html) =>
                setFormData({ ...formData, instructions: html })
              }
              placeholder="Write instructions..."
              minHeight="120px"
            />
          </div>

          <div className="w-1/2">
            <Input
              label="Min Passing Score"
              type="number"
              icon={Trophy}
              required
              value={formData.min_score}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  min_score: parseInt(e.target.value) || 0,
                })
              }
            />
          </div>

          {formData.category === "Multiple Choice" && (
            <div className="space-y-4 pt-4 border-t-2 border-border">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-primary flex items-center gap-2">
                  <Target size={18} /> Questions
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      questions: [
                        ...formData.questions,
                        {
                          question_text: "",
                          opt_a: "",
                          opt_b: "",
                          opt_c: "",
                          opt_d: "",
                          correct_answer: "a",
                        },
                      ],
                    })
                  }
                  className="text-xs py-2 px-4 rounded-xl border-2 border-primary/20 hover:border-primary/50 transition-all"
                >
                  <Plus className="w-4 h-4 mr-1" /> Add question
                </Button>
              </div>
              {formData.questions.map((q, idx) => (
                <div
                  key={idx}
                  className="p-5 bg-muted/20 border-2 border-border rounded-2xl space-y-4"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold bg-primary/10 text-primary px-3 py-1 rounded-full uppercase">
                      Q #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          questions: formData.questions.filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                      className="text-destructive p-1.5"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <textarea
                    required
                    placeholder="Question..."
                    className="w-full p-3 bg-background border-2 border-border rounded-xl outline-none"
                    value={q.question_text}
                    onChange={(e) => {
                      const newQ = [...formData.questions];
                      newQ[idx].question_text = e.target.value;
                      setFormData({
                        ...formData,
                        questions: newQ,
                      });
                    }}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {["a", "b", "c", "d"].map((opt) => (
                      <Input
                        key={opt}
                        required
                        placeholder={`Option ${opt.toUpperCase()}`}
                        value={(q as any)[`opt_${opt}`]}
                        onChange={(e) => {
                          const newQ = [...formData.questions];
                          (newQ[idx] as any)[`opt_${opt}`] =
                            e.target.value;
                          setFormData({
                            ...formData,
                            questions: newQ,
                          });
                        }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-4 pt-2 border-t text-xs">
                    <span className="font-semibold text-primary text-left">
                      Kunci Jawaban:
                    </span>
                    <div className="flex gap-3 text-left">
                      {["a", "b", "c", "d"].map((opt) => (
                        <label
                          key={opt}
                          className="flex items-center gap-1 cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={`correct-${idx}`}
                            checked={q.correct_answer === opt}
                            onChange={() => {
                              const newQ = [
                                ...formData.questions,
                              ];
                              newQ[idx].correct_answer = opt;
                              setFormData({
                                ...formData,
                                questions: newQ,
                              });
                            }}
                            className="w-4 h-4 accent-primary"
                          />
                          <span className="font-semibold">
                            {opt}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {formData.category === "Essay" && (
            <div className="space-y-4 pt-4 border-t-2 border-border">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold text-primary flex items-center gap-2">
                  <ListOrdered size={18} /> Essay questions
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      essay_questions: [
                        ...formData.essay_questions,
                        { question_text: "", max_score: 10 },
                      ],
                    })
                  }
                  className="text-xs py-2 px-4 rounded-xl border-2 border-primary/20 hover:border-primary/50 transition-all"
                >
                  <Plus className="w-4 h-4 mr-1" /> Add question
                </Button>
              </div>

              {formData.essay_questions.map((q, idx) => (
                <div
                  key={idx}
                  className="p-5 bg-muted/20 border-2 border-border rounded-2xl space-y-4 relative group transition-all hover:border-primary/30"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex gap-4 items-center">
                      <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 text-primary text-xs font-semibold">
                        {idx + 1}
                      </span>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                        Essay entry
                      </p>
                    </div>
                    {formData.essay_questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            essay_questions:
                              formData.essay_questions.filter(
                                (_, i) => i !== idx,
                              ),
                          })
                        }
                        className="text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>

                  <WysiwygEditor
                    value={q.question_text}
                    onChange={(html) => {
                      const newQ = [
                        ...formData.essay_questions,
                      ];
                      newQ[idx].question_text = html;
                      setFormData({
                        ...formData,
                        essay_questions: newQ,
                      });
                    }}
                    placeholder="Type your essay question here..."
                    minHeight="100px"
                  />

                  <div className="w-1/3">
                    <Input
                      label="Points weight"
                      type="number"
                      icon={Trophy}
                      placeholder="10"
                      value={q.max_score}
                      onChange={(e) => {
                        const newQ = [
                          ...formData.essay_questions,
                        ];
                        newQ[idx].max_score =
                          parseInt(e.target.value) || 0;
                        setFormData({
                          ...formData,
                          essay_questions: newQ,
                        });
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="sticky bottom-0 bg-card pt-4 pb-6 flex justify-center">
            <Button
              variant="primary"
              className="px-12 py-4 shadow-xl rounded-2xl font-semibold text-sm tracking-widest"
              type="submit"
              disabled={loading}
            >
              <Save className="w-5 h-5 mr-2" />
              {loading
                ? "Saving..."
                : editData
                  ? "Update assessment"
                  : "Create assessment"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}