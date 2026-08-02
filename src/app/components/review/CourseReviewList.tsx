import { useEffect, useState } from "react";
import { Star, MessageSquare, User } from "lucide-react";
import { supabase } from "/src/utils/supabase-client";
import { Card } from "../../components/ui/Card";

export const CourseReviewList = ({
  courseId,
}: {
  courseId: number;
}) => {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 🔥 Fungsi Helper untuk sensor nama (Mirwa -> M***a)
  const maskName = (name: string) => {
    if (!name) return "Anonymous";
    const trimmedName = name.trim();
    if (trimmedName.length <= 2) return trimmedName;
    return `${trimmedName.charAt(0)}${"*".repeat(trimmedName.length - 2)}${trimmedName.slice(-1)}`;
  };

  useEffect(() => {
    fetchReviews();
  }, [courseId]);

  async function fetchReviews() {
    try {
      const { data, error } = await supabase
        .from("reviews")
        .select(
          `
          *,
          is_anonymous, 
          users (name)
        `,
        )
        .eq("course_id", courseId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setReviews(data || []);
    } catch (err) {
      console.error("Error fetching reviews:", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading)
    return (
      <p className="text-center py-10 opacity-50 animate-pulse">
        Loading reviews...
      </p>
    );

  return (
    <div className="space-y-6 mt-10">
      {/* Header Section */}
      <div className="flex items-center gap-3 border-b-2 border-slate-100 pb-4">
        <div className="p-2 bg-primary/10 rounded-lg text-primary">
          <MessageSquare className="w-5 h-5" />
        </div>
        <h2 className="text-2xl font-semibold  tracking-tight text-primary">
          Student Reviews
        </h2>
        <div className="ml-auto bg-primary text-white px-3 py-1 rounded-full text-xs font-semibold">
          {reviews.length}
        </div>
      </div>

      {reviews.length === 0 ? (
        <Card className="text-center py-16 bg-slate-50/50 border-dashed border-2 opacity-60">
          No reviews yet for this course. Be the first to
          review!
        </Card>
      ) : (
        /* 🔥 FIX: Mengubah md:grid-cols-2 menjadi grid-cols-1 agar panjang kotak lurus penuh */
        <div className="grid grid-cols-1 gap-6">
          {reviews.map((rev) => (
            <Card
              key={rev.review_id}
              className="p-6 border-2 border-slate-50 hover:border-primary/20 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 group w-full"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                    <User className="w-5 h-5 text-slate-400 group-hover:text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-slate-800 leading-none mb-1">
                      {/* 🔥 Logika Sensor Nama */}
                      {rev.is_anonymous
                        ? maskName(rev.users?.name)
                        : rev.users?.name ||
                          "Anonymous Student"}
                    </p>
                    <p className="text-[10px] text-slate-400 font-semibold tracking-tighter">
                      Verified Student
                    </p>
                  </div>
                </div>

                {/* Star Rating */}
                <div className="flex gap-0.5 bg-slate-50 px-2 py-1 rounded-lg">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={14}
                      className={`${
                        i < rev.rating
                          ? "fill-[#C59A35] text-[#C59A35]"
                          : "fill-slate-200 text-slate-200"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Comment Body */}
              <div className="relative">
                <p className="text-sm text-slate-600 leading-relaxed pl-4 border-l-2 border-slate-100 group-hover:border-primary/30 transition-colors">
                  "{rev.comment || "No comment provided."}"
                </p>
              </div>

              {/* Date */}
              <div className="mt-4 pt-4 border-t border-slate-50 flex justify-end">
                <p className="text-[10px] font-semibold text-slate-300 tracking-widest">
                  {new Date(rev.created_at).toLocaleDateString(
                    "id-ID",
                    {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    },
                  )}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};