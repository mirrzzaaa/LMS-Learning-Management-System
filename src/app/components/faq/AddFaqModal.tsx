import { useState, useEffect } from "react";
import { X, Save, HelpCircle } from "lucide-react";
import { Button } from "../Button";
import { motion, AnimatePresence } from "motion/react";
import { useFaqs } from "../../hooks/useFaqs";

interface AddFaqModalProps {
  onClose: () => void;
  onSuccess: () => void;
  editData?: any;
}

export function AddFaqModal({
  onClose,
  onSuccess,
  editData,
}: AddFaqModalProps) {
  const { addFaq, updateFaq, loading } = useFaqs();
  const [formData, setFormData] = useState({
    question: "",
    answer: "",
    order_index: 0,
    is_active: true,
  });

  useEffect(() => {
    if (editData) setFormData(editData);
  }, [editData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editData) {
        await updateFaq(editData.faq_id, formData);
      } else {
        await addFaq(formData);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[70] p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        transition={{
          type: "spring",
          damping: 25,
          stiffness: 300,
        }}
        onClick={(e) => e.stopPropagation()}
        className="bg-card border-2 border-border rounded-3xl max-w-xl w-full p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto custom-scrollbar"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-3xl font-semibold tracking-tighter text-primary">
              {editData ? "Modify FAQ" : "New FAQ Entry"}
            </h2>
          </div>
          <p className="text-xs font-medium text-muted-foreground tracking-widest">
            Dashboard Content Management
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Question Input */}
          <div className="text-left">
            <label className="block text-[10px] font-semibold tracking-widest text-muted-foreground mb-2">
              Question / Title
            </label>
            <input
              type="text"
              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:border-primary outline-none transition-all font-medium"
              placeholder="e.g. How do I access the AI mentor?"
              value={formData.question}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  question: e.target.value,
                })
              }
              required
            />
          </div>

          {/* Answer Input */}
          <div className="text-left">
            <label className="block text-[10px] font-semibold tracking-widest text-muted-foreground mb-2">
              Detailed Answer
            </label>
            <textarea
              rows={5}
              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:border-primary outline-none transition-all text-sm leading-relaxed"
              placeholder="Provide a clear and concise explanation..."
              value={formData.answer}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  answer: e.target.value,
                })
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Order Index */}
            <div className="text-left">
              <label className="block text-[10px] font-semibold tracking-widest text-muted-foreground mb-2">
                Display Order (Index)
              </label>
              <input
                type="number"
                className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:border-primary outline-none transition-all font-mono"
                value={formData.order_index}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    order_index: parseInt(e.target.value) || 0,
                  })
                }
              />
            </div>

            {/* Status Checkbox */}
            <div className="flex items-center gap-3 bg-muted/20 px-4 py-3 rounded-xl border-2 border-border mt-auto">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    is_active: e.target.checked,
                  })
                }
                className="w-5 h-5 accent-primary cursor-pointer"
              />
              <label
                htmlFor="is_active"
                className="text-sm font-semibold tracking-tight cursor-pointer select-none"
              >
                Visible to Students
              </label>
            </div>
          </div>

          {/* Action Button */}
          <div className="pt-4">
            <Button
              type="submit"
              variant="primary"
              className="w-full py-4 font-semibold tracking-widest shadow-lg shadow-primary/20"
              disabled={loading}
            >
              <Save size={18} className="mr-3" />
              {loading
                ? "Processing..."
                : editData
                  ? "Update FAQ"
                  : "Publish FAQ"}
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}