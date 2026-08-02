import { useState, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";
import {
  X,
  Upload,
  Link as LinkIcon,
  CheckCircle2,
  Film,
  AlertCircle,
  Save,
  Clock,
  Send,
  Pause,
  Play,
  AlignLeft,
  BookOpen,
} from "lucide-react";
import { Button } from "../Button";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "../../contexts/AuthContext";
import { Alert } from "../ui/Alert";

interface PublicVideoModalProps {
  onClose: () => void;
  onSuccess: () => void;
  editData?: any;
}

export function PublicVideoModal({
  onClose,
  onSuccess,
  editData,
}: PublicVideoModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState<number | null>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]); // 🔥 Tambahan: State Courses

  const [status, setStatus] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    video_url: "",
    cat_id: "",
    course_id: "", // 🔥 Tambahan: State Form Course
    status: "draft",
    thumbnail_url: "",
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(
    null,
  );
  const [previewUrl, setPreviewUrl] = useState("");

  const isReadOnly =
    userRole === 2 &&
    (formData.status === "published" ||
      formData.status === "pending");

  const showStatusBar =
    formData.status === "pending" ||
    formData.status === "published";

  useEffect(() => {
    loadInitialData();
    if (editData) {
      setFormData({
        title: editData.title || "",
        description: editData.description || "",
        video_url: editData.video_url || "",
        cat_id: editData.cat_id?.toString() || "",
        course_id: editData.course_id?.toString() || "", // 🔥 Load course_id
        status: editData.status || "draft",
        thumbnail_url: editData.thumbnail_url || "",
      });
      if (editData.thumbnail_url) {
        setPreviewUrl(editData.thumbnail_url);
      }
    } else {
      setFormData({
        title: "",
        description: "",
        video_url: "",
        cat_id: "",
        course_id: "",
        status: "draft",
        thumbnail_url: "",
      });
      setPreviewUrl("");
    }
  }, [editData]);

  async function loadInitialData() {
    try {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      const [cats, userData] = await Promise.all([
        supabase.from("categories").select("*"),
        authUser
          ? supabase
              .from("users")
              .select("role_id")
              .eq("user_id", authUser.id)
              .single()
          : null,
      ]);

      setCategories(cats.data || []);

      const role = userData?.data?.role_id ?? null;
      setUserRole(role);

      // Query courses berdasarkan role
      let coursesQuery = supabase
        .from("courses")
        .select("course_id, title")
        .eq("status", "published");

      if (role === 2 && authUser) {
        // Mentor: hanya course yang dia assign
        coursesQuery = coursesQuery.eq(
          "mentor_id",
          authUser.id,
        );
      }
      // Admin (role === 1): tidak ada filter tambahan, semua published

      const { data: crsData } = await coursesQuery;
      setCourses(crsData || []);
    } catch (e) {
      console.error(e);
    }
  }

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setStatus(null);
    }
  };

  async function uploadThumbnail() {
    if (!selectedFile) return formData.thumbnail_url;
    const fileExt = selectedFile.name.split(".").pop();
    const fileName = `video-thumbnails/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const { error: uploadError } = await supabase.storage
      .from("thumbnails")
      .upload(fileName, selectedFile);
    if (uploadError) throw uploadError;
    const { data } = supabase.storage
      .from("thumbnails")
      .getPublicUrl(fileName);
    return data.publicUrl;
  }

  const handleSubmit = async (
    e?: React.FormEvent,
    forcedStatus?: string,
  ) => {
    if (e) e.preventDefault();
    if ((isReadOnly && !forcedStatus) || loading) return;

    // 🔥 VALIDASI: Thumbnail opsional, yang lain WAJIB
    if (
      !formData.title.trim() ||
      !formData.description.trim() ||
      !formData.video_url.trim() ||
      !formData.cat_id ||
      !formData.course_id // Course wajib diisi
    ) {
      return setStatus({
        type: "error",
        msg: "Failed! Title, Description, Category, URL, and Course are required",
      });
    }

    try {
      setLoading(true);
      setStatus(null);
      const finalThumbnailUrl = await uploadThumbnail();

      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        video_url: formData.video_url.trim(),
        cat_id: Number(formData.cat_id),
        course_id: Number(formData.course_id), // 🔥 Include course_id
        status: forcedStatus || formData.status,
        thumbnail_url: finalThumbnailUrl || null,
        mentor_id: editData?.mentor_id || user?.id,
        created_by: editData?.created_by || user?.id,
      };

      let result;
      if (editData) {
        result = await supabase
          .from("public_videos")
          .update(payload)
          .eq("video_id", editData.video_id);
      } else {
        result = await supabase
          .from("public_videos")
          .insert([payload]);
      }

      if (result.error) throw result.error;
      setStatus({
        type: "success",
        msg: "Data saved successfully!",
      });
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err: any) {
      setStatus({
        type: "error",
        msg: err.message || "Failed to process request",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 text-left">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card rounded-2xl border border-border w-full max-w-2xl h-[90vh] flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="flex justify-between items-center p-6 border-b border-border bg-card">
          <h2 className="text-2xl font-semibold">
            {editData
              ? isReadOnly
                ? "Review Video Detail"
                : "Edit Video Asset"
              : "Add Public Video"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={(e) => handleSubmit(e)}
          className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar"
        >
          {showStatusBar && (
            <div
              className={`flex items-center gap-3 p-4 rounded-xl border ${formData.status === "published" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600" : "bg-amber-500/10 border-amber-500/20 text-amber-600"}`}
            >
              {formData.status === "published" ? (
                <CheckCircle2 size={20} />
              ) : (
                <Clock size={20} />
              )}
              <div>
                <p className="text-sm font-semibold tracking-tight">
                  Status: {formData.status}
                </p>
                <p className="text-xs opacity-80">
                  {formData.status === "published"
                    ? "Video is live for everyone."
                    : "Under review by admin."}
                </p>
              </div>
            </div>
          )}

          {/* 🔥 BALIKIN: Admin Visibility Control */}
          {editData && userRole === 1 && (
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
                <div>
                  <p className="text-sm font-semibold">
                    Visibility Control
                  </p>
                  <p className="text-[10px] text-muted-foreground font-semibold">
                    Admin Quick Action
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
                onClick={() => {
                  const newStatus =
                    formData.status === "published"
                      ? "draft"
                      : "published";
                  setFormData((p) => ({
                    ...p,
                    status: newStatus,
                  }));
                  handleSubmit(undefined, newStatus);
                }}
              >
                {formData.status === "published"
                  ? "Set Draft"
                  : "Approve & Publish"}
              </Button>
            </div>
          )}

          {/* 🔥 BALIKIN: Ajukan Publish Button */}
          {editData &&
            userRole === 2 &&
            formData.status === "draft" && (
              <div className="p-4 bg-primary/5 rounded-xl border border-primary/20 flex items-center justify-between text-primary">
                <div className="flex items-center gap-3 text-left">
                  <Send size={20} />
                  <div>
                    <p className="text-sm font-semibold">
                      Ready to Go Public?
                    </p>
                    <p className="text-[10px] opacity-80">
                      Submit this video for Admin approval.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-primary hover:bg-primary hover:text-white"
                  onClick={() => {
                    setFormData((p) => ({
                      ...p,
                      status: "pending",
                    }));
                    handleSubmit(undefined, "pending");
                  }}
                >
                  Set as Published
                </Button>
              </div>
            )}

          <AnimatePresence>
            {status && (
              <Alert
                variant={status.type}
                className="rounded-xl border shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">
                    {status.msg}
                  </span>
                </div>
              </Alert>
            )}
          </AnimatePresence>

          <div className="space-y-4">
            <div className="text-left">
              <label className="block text-sm font-medium mb-2 tracking-tighter text-muted-foreground">
                Video Title *
              </label>
              <input
                required
                disabled={isReadOnly}
                className="w-full px-4 py-3 bg-background border border-border rounded-lg outline-none disabled:bg-muted/50 font-medium"
                placeholder="Enter video title..."
                value={formData.title}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    title: e.target.value,
                  })
                }
              />
            </div>

            <div className="text-left">
              <label className="block text-sm font-medium mb-2 tracking-tighter text-muted-foreground">
                Description *
              </label>
              <textarea
                disabled={isReadOnly}
                rows={4}
                className="w-full px-4 py-3 bg-background border border-border rounded-lg outline-none disabled:bg-muted/50 font-medium resize-none custom-scrollbar"
                placeholder="Tell students what this video is about..."
                value={formData.description}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    description: e.target.value,
                  })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="text-left">
                <label className="block text-sm font-medium mb-2 tracking-tighter text-muted-foreground">
                  Category *
                </label>
                <select
                  required
                  disabled={isReadOnly}
                  className="w-full px-4 py-3 bg-background border border-border rounded-lg outline-none font-medium disabled:bg-muted/50"
                  value={formData.cat_id}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cat_id: e.target.value,
                    })
                  }
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.cat_id} value={c.cat_id}>
                      {c.cat_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 🔥 TAMBAHAN: Dropdown Course Terikat */}
              <div className="text-left">
                <label className="block text-sm font-medium mb-2 tracking-tighter text-muted-foreground">
                  Promoted Course *
                </label>
                <div className="relative">
                  <select
                    required
                    disabled={isReadOnly}
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg outline-none font-medium disabled:bg-muted/50 appearance-none"
                    value={formData.course_id}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        course_id: e.target.value,
                      })
                    }
                  >
                    <option value="">Select Course</option>
                    {courses.map((crs) => (
                      <option
                        key={crs.course_id}
                        value={crs.course_id}
                      >
                        {crs.title}
                      </option>
                    ))}
                  </select>
                  <BookOpen
                    size={16}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
                  />
                </div>
              </div>
            </div>

            <div className="text-left">
              <label className="block text-sm font-medium mb-2 tracking-tighter text-muted-foreground">
                Link URL *
              </label>
              <div className="relative">
                <LinkIcon
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                  size={18}
                />
                <input
                  required
                  disabled={isReadOnly}
                  type="url"
                  className="w-full pl-12 pr-4 py-3 bg-background border border-border rounded-lg outline-none font-medium disabled:bg-muted/50"
                  placeholder="https://youtube.com/..."
                  value={formData.video_url}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      video_url: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="text-left">
              <label className="block text-sm font-medium mb-2 tracking-tighter text-muted-foreground">
                Cover Thumbnail (Optional)
              </label>
              <div className="border-2 border-dashed border-border rounded-lg p-2 bg-muted/5">
                {previewUrl ? (
                  <div className="relative group">
                    <img
                      src={previewUrl}
                      className="w-full h-48 object-cover rounded-lg"
                      alt="Preview"
                    />
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setPreviewUrl("");
                          setFormData({
                            ...formData,
                            thumbnail_url: "",
                          });
                        }}
                        className="absolute top-2 right-2 p-1.5 bg-destructive text-white rounded-full shadow-lg"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ) : (
                  <label
                    className={`cursor-pointer py-8 flex flex-col items-center justify-center transition-colors ${isReadOnly ? "cursor-not-allowed" : "hover:bg-muted/10"}`}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isReadOnly}
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <Upload className="w-10 h-10 text-muted-foreground mb-2" />
                    <p className="text-xs font-medium text-muted-foreground">
                      Upload Thumbnail Image
                    </p>
                  </label>
                )}
              </div>
            </div>
          </div>
        </form>

        <div className="p-6 border-t border-border bg-card flex gap-3">
          {!isReadOnly && (
            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              className="flex-1 py-3"
              onClick={() => handleSubmit()}
            >
              {loading ? (
                "Processing..."
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <Save size={18} />
                  <span className="font-semibold">
                    {editData ? "Save Changes" : "Create Asset"}
                  </span>
                </div>
              )}
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
}