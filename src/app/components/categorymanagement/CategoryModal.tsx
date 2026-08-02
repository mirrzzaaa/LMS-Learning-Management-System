import { motion } from "motion/react";
import { X } from "lucide-react";
import { Button } from "../Button";
import { Input } from "../ui/Input";

interface CategoryModalProps {
  showModal: boolean;
  setShowModal: (show: boolean) => void;
  editingCategory: any;
  formData: { name: string; description: string };
  setFormData: (data: any) => void;
  handleSubmit: (e: React.FormEvent) => void;
  loading: boolean;
}

export function CategoryModal({
  showModal,
  setShowModal,
  editingCategory,
  formData,
  setFormData,
  handleSubmit,
  loading,
}: CategoryModalProps) {
  if (!showModal) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={() => setShowModal(false)}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-card border-2 border-border rounded-2xl max-w-md w-full p-8 shadow-2xl relative"
      >
        <button
          onClick={() => setShowModal(false)}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-2xl font-semibold mb-6 text-primary">
          {editingCategory ? "Edit Category" : "New Category"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Category Name"
            type="text"
            value={formData.name}
            onChange={(e) =>
              setFormData({ ...formData, name: e.target.value })
            }
            placeholder="e.g. Artificial Intelligence"
            required
          />

          <div>
            <label className="block text-sm font-semibold mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  description: e.target.value,
                })
              }
              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all min-h-[120px]"
              placeholder="Brief details about this category..."
              required
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={loading}
          >
            {loading
              ? "Saving..."
              : editingCategory
                ? "Update Category"
                : "Create Category"}
          </Button>
        </form>
      </motion.div>
    </motion.div>
  );
}