import { useState, useEffect } from "react";
import {
  X,
  Save,
  PlayCircle,
  Type,
  Hash,
  Link as LinkIcon,
} from "lucide-react";
import { Button } from "../Button";
import { Input } from "../ui/Input";
import { Alert } from "../ui/Alert";
import { motion } from "motion/react";
import { publicApiCall } from "/src/utils/supabase-client";
import ReactQuill from "react-quill";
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

export function LessonModal({
  subId,
  onClose,
  onSuccess,
  currentOrder = 1,
  editData,
}: any) {
  const [loading, setLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{
    show: boolean;
    message: string;
  }>({
    show: false,
    message: "",
  });

  const [formData, setFormData] = useState({
    title: "",
    content_type: "video",
    content_url: "",
    content_text: "",
  });

  useEffect(() => {
    if (editData) {
      setFormData({
        title: editData.title || "",
        content_type: editData.content_type || "video",
        content_url: editData.content_url || "",
        content_text: editData.content_text || "",
      });
    }
  }, [editData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = editData
        ? `/admin/lessons/${editData.lesson_id}`
        : "/admin/lessons";
      const method = editData ? "PUT" : "POST";
      const payload = {
        sub_id: subId,
        title: formData.title,
        content_type: formData.content_type,
        content_url:
          formData.content_type === "text"
            ? ""
            : formData.content_url,
        content_text:
          formData.content_type === "text"
            ? formData.content_text
            : "",
        order_index: editData
          ? editData.order_index
          : currentOrder,
      };

      await publicApiCall(endpoint, {
        method,
        body: JSON.stringify(payload),
      });
      onSuccess();
      onClose();
    } catch (error: any) {
      setAlertConfig({
        show: true,
        message: "Failed to process lesson: " + error.message,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card rounded-2xl border-2 border-border w-full max-w-2xl flex flex-col shadow-2xl overflow-hidden max-h-[90vh]"
      >
        <div className="flex justify-between items-center p-6 border-b-2 border-border bg-card">
          <div className="flex items-center gap-3">
            <PlayCircle className="text-primary w-6 h-6" />
            <h2 className="text-xl font-semibold">
              {editData ? "Edit" : "Add"} Lesson
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-6 text-left custom-scrollbar"
        >
          {/* 🔥 UI ALERT FOR ERROR */}
          {alertConfig.show && (
            <Alert
              variant="error"
              onClose={() =>
                setAlertConfig({ ...alertConfig, show: false })
              }
            >
              {alertConfig.message}
            </Alert>
          )}

          {/* 🔥 REFACTORED INPUT TITLE */}
          <Input
            label="Lesson Title"
            icon={Type}
            required
            placeholder="Title"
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
                Content Type
              </label>
              <select
                className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
                value={formData.content_type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    content_type: e.target.value,
                  })
                }
              >
                <option value="video">Video</option>
                <option value="file">Document</option>
                <option value="text">Teks</option>
              </select>
            </div>
            {/* 🔥 REFACTORED INPUT ORDER */}
            <Input
              label="Order Index"
              type="number"
              readOnly
              className="bg-muted"
              value={
                editData ? editData.order_index : currentOrder
              }
            />
          </div>

          {formData.content_type !== "text" ? (
            /* 🔥 REFACTORED INPUT URL */
            <Input
              label={`Content URL (${formData.content_type})`}
              icon={LinkIcon}
              type="url"
              required
              placeholder="https://..."
              value={formData.content_url}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  content_url: e.target.value,
                })
              }
            />
          ) : (
            <div className="min-h-[300px] flex flex-col space-y-2">
              <label className="block text-sm font-semibold text-foreground">
                Material Text Content
              </label>
              <div className="not-italic">
                <ReactQuill
                  theme="snow"
                  modules={quillModules}
                  value={formData.content_text}
                  onChange={(val) =>
                    setFormData({
                      ...formData,
                      content_text: val,
                    })
                  }
                  className="flex-1 bg-background rounded-xl overflow-hidden border-2 border-border"
                />
              </div>
            </div>
          )}

          {/*  STICKY FOOTER BIAR GAK TEMBUS PANDANG */}
          <div className="sticky bottom-0 left-0 right-0 bg-card pt-5 pb-2 mt-6 border-t-2 border-border z-50">
            <Button
              variant="primary"
              className="w-full py-7 shadow-xl shadow-primary/20 transition-all active:scale-[0.98]"
              type="submit"
              disabled={loading}
            >
              <Save className="w-5 h-5 mr-2" />{" "}
              {loading
                ? "Saving..."
                : editData
                  ? "Update Lesson"
                  : "Create Lesson"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}