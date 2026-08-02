import { Star } from "lucide-react";
import { CourseReviewList } from "../review/CourseReviewList";

export function ReviewManager({ courseId, ratingStats }: any) {
  return (
    <div className="space-y-6 text-left">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card border-2 border-border rounded-2xl p-6 flex flex-col items-center justify-center shadow-sm">
          <p className="text-[10px] font-semibold  tracking-[0.2em] text-muted-foreground mb-2">
            Average Rating
          </p>
          <div className="flex items-center gap-3">
            <span className="text-5xl font-semibold text-slate-900">
              {ratingStats.avg.toFixed(1)}
            </span>
            <div className="flex flex-col">
              <div className="flex gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    className={
                      i < Math.round(ratingStats.avg)
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-200"
                    }
                  />
                ))}
              </div>
              <span className="text-[10px] font-semibold text-muted-foreground mt-1 ">
                Based on {ratingStats.total} reviews
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
        <CourseReviewList courseId={Number(courseId)} />
      </div>
    </div>
  );
}