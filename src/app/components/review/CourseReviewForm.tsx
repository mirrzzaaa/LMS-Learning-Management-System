import { useState } from "react";
import { Star, Send, EyeOff, Eye } from "lucide-react";
import { supabase } from "/src/utils/supabase-client";
import { Button } from "../../components/Button";
import { Card } from "../../components/ui/Card";
import { Alert } from "../../components/ui/Alert";

interface ReviewFormProps {
  courseId: number;
  userId: string;
  studentName?: string; // Tambahkan ini agar sensor nama jalan
  onSuccess?: () => void;
}

export const CourseReviewForm = ({
  courseId,
  userId,
  studentName = "Student",
  onSuccess,
}: ReviewFormProps) => {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0)
      return setStatus({
        type: "error",
        msg: "Please select a rating star!",
      });

    try {
      setLoading(true);
      const { error } = await supabase.from("reviews").insert([
        {
          course_id: courseId,
          user_id: userId,
          rating,
          comment: comment.trim(),
          is_anonymous: isAnonymous,
        },
      ]);

      if (error) {
        if (error.code === "23505")
          throw new Error(
            "You have already reviewed this course.",
          );
        throw error;
      }

      setStatus({
        type: "success",
        msg: "Thank you! Your review has been submitted.",
      });
      setRating(0);
      setComment("");
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setStatus({ type: "error", msg: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="mt-8 border-2 border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="bg-slate-50 border-b border-slate-100 p-4 text-center">
        <h3 className="text-xl font-semibold text-[#094F40] tracking-tight">
          Course Completed!
        </h3>
        <p className="text-xs text-muted-foreground font-medium tracking-widest mt-1">
          Share your experience with others
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {status && (
          <Alert variant={status.type}>{status.msg}</Alert>
        )}

        {/* Rating Stars Section */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex justify-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHover(star)}
                onMouseLeave={() => setHover(0)}
                className="transition-all duration-200 hover:scale-125 focus:outline-none"
              >
                <Star
                  size={40}
                  strokeWidth={1.5}
                  className={`transition-colors duration-200 ${
                    (hover || rating) >= star
                      ? "fill-[#C59A35] text-[#C59A35]"
                      : "fill-slate-100 text-slate-300"
                  }`}
                />
              </button>
            ))}
          </div>
          <p className="text-[10px] font-semibold text-slate-400 tracking-tighter">
            {rating > 0
              ? `You rated ${rating} out of 5 stars`
              : "Click to rate"}
          </p>
        </div>

        {/* Textarea Section */}
        <textarea
          className="w-full p-5 bg-slate-100 border-2 border-slate-200 rounded-2xl focus:bg-white focus:border-primary focus:ring-0 outline-none transition-all resize-none text-slate-700 placeholder:text-slate-400 font-medium"
          placeholder="Tell us what you liked or what we can improve..."
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* Toggle Switch Section */}
        <div className="flex flex-col gap-4">
          <div
            onClick={() => setIsAnonymous(!isAnonymous)}
            className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group transition-all hover:border-slate-200 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-xl transition-all duration-300 ${
                  isAnonymous
                    ? "bg-amber-100 text-amber-600"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {isAnonymous ? (
                  <EyeOff size={20} />
                ) : (
                  <Eye size={20} />
                )}
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold text-slate-700 tracking-tight leading-none">
                  Hide Identity
                </p>
                <p className="text-[10px] text-slate-400 font-semibold tracking-tighter mt-1">
                  {isAnonymous
                    ? `Showing as: ${studentName.charAt(0)}***${studentName.charAt(studentName.length - 1)}`
                    : "Your full name will be visible"}
                </p>
              </div>
            </div>

            <div
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-300 ${
                isAnonymous ? "bg-primary" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-300 shadow-sm ${
                  isAnonymous
                    ? "translate-x-6"
                    : "translate-x-1"
                }`}
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full py-7 text-lg font-semibold tracking-widest shadow-lg shadow-primary/20"
            disabled={loading}
          >
            {loading ? "Submitting..." : "Post Review"}
            <Send className="w-5 h-5 ml-3" />
          </Button>
        </div>
      </form>
    </Card>
  );
};