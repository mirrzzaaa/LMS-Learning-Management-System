import { useState, useEffect, useRef } from "react";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { Button } from "../Button";
import { supabase } from "../../../utils/supabase-client";
import {
  Save,
  Plus,
  X,
  Camera,
  Loader2,
  Globe,
  Pencil,
  Instagram,
  Linkedin,
} from "lucide-react";

export function MentorProfileCard({
  profile,
  userData,
  onSave,
}: {
  profile: any;
  userData: any;
  onSave: (data: any) => Promise<void>;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bioRef = useRef<HTMLTextAreaElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newSkill, setNewSkill] = useState("");
  const [formData, setFormData] = useState({
    avatar_url: "",
    expert_label: "AI Mentor",
    headline: "",
    bio: "",
    skills: [] as string[],
    instagram_username: "",
    linkedin_url: "",
  });

  const adjustBioHeight = () => {
    if (bioRef.current) {
      bioRef.current.style.height = "auto";
      bioRef.current.style.height = `${bioRef.current.scrollHeight}px`;
    }
  };

  useEffect(() => {
    if (profile) {
      setFormData({
        avatar_url: profile.avatar_url || "",
        expert_label: profile.expert_label || "AI Mentor",
        headline: profile.headline || "",
        bio: profile.bio || "",
        skills: profile.skills || [],
        instagram_username: profile.instagram_username || "",
        linkedin_url: profile.linkedin_url || "",
      });

      setTimeout(adjustBioHeight, 50);
    }
  }, [profile]);

  useEffect(() => {
    adjustBioHeight();
  }, [formData.bio]);

  const name = userData?.name || profile?.users?.name || "user";

  const handleUploadPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file || !userData?.user_id) return;

    try {
      setIsUploading(true);
      const fileExt = file.name.split(".").pop();
      const fileName = `${userData.user_id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("mentors")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("mentors")
        .getPublicUrl(fileName);
      const finalUrl = data.publicUrl;

      setFormData((prev) => ({
        ...prev,
        avatar_url: finalUrl,
      }));
    } catch (err: any) {
      console.error("Upload failed:", err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const addSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSkill && !formData.skills.includes(newSkill)) {
      setFormData({
        ...formData,
        skills: [...formData.skills, newSkill],
      });
      setNewSkill("");
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter(
        (s) => s !== skillToRemove,
      ),
    });
  };

  const handleSaveClick = async () => {
    try {
      setIsSaving(true);
      await onSave(formData);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="bg-white rounded-2xl p-8 shadow-l border border-gray text-center space-y-6">
      <div className="relative inline-block">
        <div
          onClick={() => fileInputRef.current?.click()}
          className="w-32 h-32 bg-primary rounded-full flex items-center justify-center shadow-l border-4 border-white/20 overflow-hidden cursor-pointer group relative"
        >
          {isUploading ? (
            <Loader2 className="w-10 h-10 text-white animate-spin" />
          ) : formData.avatar_url || userData?.avatar_url ? (
            <img
              src={formData.avatar_url || userData?.avatar_url}
              className="w-full h-full object-cover"
              alt="Profile"
              key={formData.avatar_url}
            />
          ) : (
            <span className="text-6xl text-white">
              {name.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
            <Camera className="text-white w-8 h-8" />
          </div>
        </div>
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/*"
          onChange={handleUploadPhoto}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="absolute -bottom-1 right-2 bg-secondary text-white p-2 rounded-full shadow-lg border-2 border-white hover:scale-110 transition-transform active:scale-95"
        >
          {isUploading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Pencil size={16} />
          )}
        </button>
      </div>

      <div>
        <h2 className="text-2xl font-semibold text-black mb-1 normal-case leading-tight">
          {name}
        </h2>
        <div className="flex items-center gap-2 text-black/70 text-sm justify-center normal-case font-medium">
          <Globe className="w-3 h-3 text-secondary" />
          <span>{formData.expert_label}</span>
        </div>
      </div>

      <hr className="border-gray/50" />

      <div className="space-y-5 text-left">
        <div className="grid grid-cols-1 gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
          <label className="text-[10px] font-semibold text-slate-400 px-1 tracking-[0.2em]">
            Media Social
          </label>

          <Input
            label="LinkedIn URL"
            value={formData.linkedin_url}
            onChange={(e) =>
              setFormData({
                ...formData,
                linkedin_url: e.target.value,
              })
            }
            placeholder="https://linkedin.com/in/username"
          />

          <Input
            label="Instagram Username"
            value={formData.instagram_username}
            onChange={(e) => {
              const val = e.target.value.replace("@", "");
              setFormData({
                ...formData,
                instagram_username: val,
              });
            }}
            placeholder="username (tanpa @)"
          />
        </div>

        <div className="grid grid-cols-1 gap-4">
          <Input
            label="Expertise Label"
            value={formData.expert_label}
            onChange={(e) =>
              setFormData({
                ...formData,
                expert_label: e.target.value,
              })
            }
            placeholder="e.g. AI Expert"
          />
          <Input
            label="Professional Headline"
            value={formData.headline}
            onChange={(e) =>
              setFormData({
                ...formData,
                headline: e.target.value,
              })
            }
            placeholder="e.g. Senior Developer"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-black/60 px-1 tracking-wider">
            Bio
          </label>
          <textarea
            ref={bioRef}
            className="w-full p-4 rounded-2xl border border-gray focus:border-secondary outline-none text-sm normal-case bg-white shadow-sm transition-all resize-none overflow-hidden font-medium"
            style={{ minHeight: "120px" }}
            placeholder="Tell your story..."
            value={formData.bio}
            onChange={(e) =>
              setFormData({ ...formData, bio: e.target.value })
            }
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-black/60 px-1">
            Skills
          </label>
          <div className="flex gap-2">
            <input
              className="flex-1 bg-white p-3 rounded-xl border border-gray focus:border-secondary outline-none text-xs font-medium"
              placeholder="Add skill..."
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && addSkill(e as any)
              }
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={addSkill}
              className="h-11"
            >
              <Plus size={18} />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {formData.skills.map((s) => (
              <Badge
                key={s}
                variant="primary"
                className="cursor-pointer font-semibold py-1 px-3"
                onClick={() => removeSkill(s)}
              >
                {s} <X size={12} className="ml-1" />
              </Badge>
            ))}
          </div>
        </div>

        <Button
          variant="primary"
          size="lg"
          onClick={handleSaveClick}
          disabled={isSaving || isUploading}
          className="w-full py-4 shadow-md transition-all active:scale-[0.98] text-black font-semibold"
        >
          {isSaving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save size={18} className="mr-2" />
          )}
          {isSaving ? "Saving..." : "Save Branding"}
        </Button>
      </div>
    </Card>
  );
}