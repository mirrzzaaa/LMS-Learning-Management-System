import { useState, useEffect } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import {
  X,
  Upload,
  Save,
  Pause,
  Play,
  Send,
  Clock,
  CheckCircle,
} from "lucide-react";
import { Button } from "../Button";
import { motion } from "motion/react";
import { supabase } from "/src/utils/supabase-client";

interface AddCourseModalProps {
  onClose: () => void;
  onSuccess: () => void;
  editCourse?: any;
}

export function AddCourseModal({
  onClose,
  onSuccess,
  editCourse,
}: AddCourseModalProps) {
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState<number | null>(null);
  const [creatorName, setCreatorName] = useState("");
  const [mentors, setMentors] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    is_free: true,
    price: 0,
    mentor_id: "",
    cat_id: "",
    image_url: "",
    status: "draft",
  });

  const formKey = editCourse
    ? `edit-${editCourse.course_id}`
    : "add-new";

  const isReadOnly =
    userRole === 1 && formData.status === "pending";

  const showStatusBar =
    formData.status === "pending" ||
    formData.status === "published";

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (editCourse) {
      setFormData({
        title: editCourse.title || "",
        description: editCourse.description || "",
        is_free: editCourse.is_free ?? true,
        price: editCourse.price || 0,
        mentor_id: editCourse.mentor_id || "",
        cat_id: editCourse.cat_id?.toString() || "",
        image_url: editCourse.image_url || "",
        status: editCourse.status || "draft",
      });
      if (editCourse.created_by)
        loadCreatorName(editCourse.created_by);
    }
  }, [editCourse]);

  async function loadInitialData() {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [cats, mnts, userData] = await Promise.all([
        supabase.from("categories").select("cat_id, cat_name"),
        supabase
          .from("users")
          .select("user_id, name")
          .eq("role_id", 2),
        user
          ? supabase
              .from("users")
              .select("name, role_id")
              .eq("user_id", user.id)
              .single()
          : null,
      ]);

      setCategories(cats.data || []);
      setMentors(mnts.data || []);

      if (userData?.data) {
        setUserRole(userData.data.role_id);
        if (!editCourse) {
          setCreatorName(userData.data.name);
          if (userData.data.role_id === 2) {
            setFormData((prev) => ({
              ...prev,
              mentor_id: user!.id,
            }));
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function loadCreatorName(creatorId: string) {
    const { data } = await supabase
      .from("users")
      .select("name")
      .eq("user_id", creatorId)
      .maybeSingle();
    if (data) setCreatorName(data.name);
  }

  async function handleImageUpload(
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    if (isReadOnly) return;
    const file = e.target.files?.[0];
    if (!file) return;

    // Tambahan Validasi Logic (Opsional tapi bagus buat performa)
    if (file.size > 2 * 1024 * 1024) {
      return alert("File terlalu besar! Maksimal 2MB.");
    }

    try {
      setLoading(true);
      const fileName = `private/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage
        .from("course-assets")
        .upload(fileName, file);
      if (error) throw error;
      const {
        data: { publicUrl },
      } = supabase.storage
        .from("course-assets")
        .getPublicUrl(fileName);
      setFormData({ ...formData, image_url: publicUrl });
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    if (e) e.preventDefault();
    if (isReadOnly || loading) return;
    if (!formData.mentor_id)
      return alert("Please select a mentor");

    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const payload: any = {
        title: formData.title,
        description: formData.description,
        cat_id: formData.cat_id
          ? parseInt(formData.cat_id)
          : null,
        price: formData.is_free
          ? 0
          : parseFloat(formData.price.toString()),
        is_free: formData.is_free,
        mentor_id: formData.mentor_id,
        image_url: formData.image_url,
        status: formData.status,
        created_by: editCourse
          ? editCourse.created_by
          : user?.id,
      };

      if (editCourse) {
        const { error } = await supabase
          .from("courses")
          .update(payload)
          .eq("course_id", editCourse.course_id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("courses")
          .insert([payload]);
        if (error) throw error;
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <motion.div
        key={formKey}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card rounded-2xl border border-border w-full max-w-2xl h-[90vh] flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="flex justify-between items-center p-6 border-b border-border bg-card">
          <h2 className="text-2xl font-semibold">
            {editCourse
              ? isReadOnly
                ? `Review Course Detail`
                : "Edit Course"
              : "Add New Course"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          id="course-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar"
        >
          {showStatusBar && (
            <div
              className={`flex items-center gap-3 p-4 rounded-xl border ${formData.status === "published" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600" : "bg-amber-500/10 border-amber-500/20 text-amber-600"}`}
            >
              {formData.status === "published" ? (
                <CheckCircle size={20} />
              ) : (
                <Clock size={20} />
              )}
              <div>
                <p className="text-sm font-semibold tracking-tight text-left">
                  Current Status: {formData.status}
                </p>
                <p className="text-xs opacity-80 text-left">
                  {formData.status === "published"
                    ? "Course is live."
                    : "Under review by admin."}
                </p>
              </div>
            </div>
          )}

          {editCourse &&
            userRole === 1 &&
            formData.status !== "pending" && (
              <div className="flex items-center justify-between p-4 bg-muted/20 rounded-xl border border-border">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shadow-sm ${formData.status === "published" ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"}`}
                  >
                    {formData.status === "published" ? (
                      <Play size={20} fill="currentColor" />
                    ) : (
                      <Pause size={20} fill="currentColor" />
                    )}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold">
                      Visibility:{" "}
                      <span className="capitalize">
                        {formData.status}
                      </span>
                    </p>
                    <p className="text-[10px] text-muted-foreground font-semibold">
                      Admin Panel
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant={
                    formData.status === "published"
                      ? "outline"
                      : "primary"
                  }
                  size="sm"
                  onClick={() =>
                    setFormData((p) => ({
                      ...p,
                      status:
                        p.status === "published"
                          ? "draft"
                          : "published",
                    }))
                  }
                >
                  {formData.status === "published"
                    ? "Set Draft"
                    : "Go Public"}
                </Button>
              </div>
            )}

          {editCourse &&
            userRole === 2 &&
            formData.status === "draft" && (
              <div className="p-4 bg-primary/5 rounded-xl border border-primary/20 flex items-center justify-between text-primary">
                <div className="flex items-center gap-3">
                  <Send size={20} />
                  <div className="text-left">
                    <p className="text-sm font-semibold">
                      Ready to Publish?
                    </p>
                    <p className="text-[10px] opacity-80">
                      Send to Admin for review.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setFormData((p) => ({
                      ...p,
                      status: "pending",
                    }))
                  }
                  className="border-primary hover:bg-primary hover:text-white"
                >
                  Set as Published
                </Button>
              </div>
            )}

          <div className="space-y-4">
            <div className="text-left">
              <label className="block text-sm font-medium mb-2 tracking-tighter text-muted-foreground">
                Course Title
              </label>
              <input
                type="text"
                disabled={isReadOnly}
                value={formData.title}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    title: e.target.value,
                  })
                }
                className="w-full px-4 py-3 bg-background border border-border rounded-lg outline-none disabled:bg-muted/50"
                required
              />
            </div>

            <div className="text-left">
              <label className="block text-sm font-medium mb-2 tracking-tighter text-muted-foreground">
                Description
              </label>
              <div
                className={`not-italic font-normal ${isReadOnly ? "pointer-events-none opacity-50" : ""}`}
              >
                <ReactQuill
                  theme="snow"
                  value={formData.description}
                  onChange={(v) =>
                    setFormData((p) => ({
                      ...p,
                      description: v,
                    }))
                  }
                  modules={{
                    toolbar: [
                      ["bold", "italic", "strike"],
                      [{ list: "ordered" }, { list: "bullet" }],
                    ],
                  }}
                  style={{
                    minHeight: "120px",
                    backgroundColor: "var(--background)",
                    borderRadius: "0.5rem",
                    fontStyle: "normal",
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <select
                disabled={isReadOnly}
                value={formData.cat_id}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    cat_id: e.target.value,
                  })
                }
                className="w-full px-4 py-3 bg-background border border-border rounded-lg disabled:bg-muted/50 text-left font-semibold not-italic"
                required
              >
                <option value="">Category</option>
                {categories.map((cat) => (
                  <option key={cat.cat_id} value={cat.cat_id}>
                    {cat.cat_name}
                  </option>
                ))}
              </select>
              <select
                disabled={userRole === 2 || isReadOnly}
                value={formData.mentor_id}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    mentor_id: e.target.value,
                  })
                }
                className="w-full px-4 py-3 bg-background border border-border rounded-lg disabled:bg-muted/50 text-left font-semibold not-italic"
                required
              >
                <option value="">Select Mentor</option>
                {mentors.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-4 bg-muted/20 rounded-xl border border-border space-y-4 font-semibold text-left">
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    disabled={isReadOnly}
                    checked={formData.is_free}
                    onChange={() =>
                      setFormData({
                        ...formData,
                        is_free: true,
                        price: 0,
                      })
                    }
                  />{" "}
                  <span>Free</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    disabled={isReadOnly}
                    checked={!formData.is_free}
                    onChange={() =>
                      setFormData({
                        ...formData,
                        is_free: false,
                      })
                    }
                  />{" "}
                  <span>Paid</span>
                </label>
              </div>
              {!formData.is_free && (
                <input
                  type="number"
                  disabled={isReadOnly}
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      price: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-4 py-3 bg-background border border-border rounded-lg disabled:bg-muted/50 font-mono"
                />
              )}
            </div>

            <div
              className={`border-2 border-dashed border-border rounded-lg p-4 text-center bg-muted/5 ${isReadOnly ? "opacity-50" : ""}`}
            >
              {formData.image_url ? (
                <div className="relative group">
                  <img
                    src={formData.image_url}
                    alt="Poster"
                    className="w-full h-48 object-cover rounded-lg"
                  />
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          image_url: "",
                        })
                      }
                      className="absolute top-2 right-2 p-1 bg-destructive text-white rounded-full"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ) : (
                <label
                  className={`cursor-pointer py-4 block ${isReadOnly ? "cursor-not-allowed" : ""}`}
                >
                  <input
                    type="file"
                    disabled={isReadOnly}
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
                  <p className="text-xs font-semibold">
                    Upload Poster
                  </p>

                  {/* KETERANGAN POSTER */}
                  <div className="mt-2 space-y-1">
                    <p className="text-[10px] text-muted-foreground italic">
                      Rasio ideal 16:9 (Lanskap)
                    </p>
                    <p className="text-[10px] text-primary font-medium">
                      Rekomendasi: 1280 x 720 px (HD)
                    </p>
                    <p className="text-[9px] text-muted-foreground/60 font-semibold">
                      Maksimal ukuran file: 2MB
                    </p>
                  </div>
                </label>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 px-1 text-left">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <p className="text-[10px] font-semibold tracking-widest text-muted-foreground">
              Created By:{" "}
              <span className="text-foreground">
                {creatorName || "Nortis AI System"}
              </span>
            </p>
          </div>
        </form>

        <div className="p-6 border-t border-border bg-card flex gap-3">
          {!isReadOnly && (
            <Button
              type="submit"
              form="course-form"
              variant="primary"
              disabled={loading}
              className="flex-1 py-3"
            >
              <Save className="w-5 h-5 mr-2" />
              <span className="font-semibold">
                {loading
                  ? "Saving..."
                  : editCourse
                    ? "Save Changes"
                    : "Create Course"}
              </span>
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
}