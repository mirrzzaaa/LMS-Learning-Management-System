import { useState, useEffect } from "react";
import { X, Save, FileText, Type } from "lucide-react";
import { Button } from "../Button";
import { Input } from "../ui/Input"; // Import Input
import { Alert } from "../ui/Alert"; // Import Alert
import { motion } from "motion/react";
import { publicApiCall } from "/src/utils/supabase-client";

export function ChapterModal({
  courseId,
  onClose,
  onSuccess,
  currentOrder = 1,
  editData,
}: any) {
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [alertConfig, setAlertConfig] = useState<{
    show: boolean;
    message: string;
  }>({
    show: false,
    message: "",
  });

  useEffect(() => {
    if (editData) setTitle(editData.sub_title || "");
  }, [editData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = editData
        ? `/admin/sub-modules/${editData.sub_id}`
        : "/admin/sub-modules";
      const method = editData ? "PUT" : "POST";
      const payload = {
        course_id: parseInt(courseId),
        sub_title: title,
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
        message: "Failed to process chapter: " + error.message,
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
        className="bg-card rounded-2xl border-2 border-border w-full max-w-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b-2 border-border bg-card">
          <div className="flex items-center gap-3">
            <FileText className="text-primary w-6 h-6" />
            <h2 className="text-xl font-semibold">
              {editData ? "Edit" : "Add"} Chapter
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
          className="p-6 space-y-6 text-left"
        >
          {/* UI ALERT FOR ERROR */}
          {alertConfig.show && (
            <Alert
              variant="destructive"
              onClose={() =>
                setAlertConfig({ ...alertConfig, show: false })
              }
            >
              {alertConfig.message}
            </Alert>
          )}

          {/* REFACTORED INPUT TITLE */}
          <Input
            label="Chapter Title"
            placeholder="Chapter Title"
            icon={Type}
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          {/* STICKY FOOTER SOLID */}
          <div className="pt-2">
            <Button
              variant="primary"
              className="w-full gap-2 py-7 shadow-xl shadow-primary/20 transition-all active:scale-[0.98]"
              type="submit"
              disabled={loading}
            >
              <Save className="w-5 h-5" />
              {loading
                ? "Processing..."
                : editData
                  ? "Update Chapter"
                  : "Save Chapter"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}