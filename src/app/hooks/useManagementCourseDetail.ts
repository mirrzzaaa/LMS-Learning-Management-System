import { useState, useEffect } from "react";
import {
  supabase,
  publicApiCall,
} from "/src/utils/supabase-client";
import { useFaqs } from "/src/hooks/useFaqs";
import { AddFaqModal } from "/src/components/faq/AddFaqModal";

export function useManagementCourseDetail(
  courseId: string | undefined,
) {
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ratingStats, setRatingStats] = useState({
    avg: 0,
    total: 0,
  });

  const fetchManagementData = async () => {
    if (!courseId) return;
    try {
      setLoading(true);
      setError(null);

      const response = await publicApiCall(
        `/admin/courses/${courseId}/full-details`,
      );
      const rawData = response?.data || response;

      if (rawData?.structure) {
        rawData.structure = rawData.structure
          .sort(
            (a: any, b: any) =>
              (a.order_index || 0) - (b.order_index || 0),
          )
          .map((module: any) => {
            // 🔥 GABUNG SEMUA DAN URUTKAN BERDASARKAN CREATED_AT (DETIK INPUT)
            const combined = [
              ...(module.lessons || []).map((l: any) => ({
                ...l,
                itemType: "lesson",
                globalId: l.lesson_id,
              })),
              ...(module.assessments || []).map((a: any) => ({
                ...a,
                itemType: "assessment",
                globalId: a.assessment_id,
              })),
            ].sort((a, b) => {
              // Siapa yang input duluan (created_at paling awal) ada di paling ATAS
              return (
                new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime()
              );
            });

            return { ...module, allItems: combined };
          });
      }
      setCourse(rawData);

      // Ambil rating
      const { data: ratings } = await supabase
        .from("reviews")
        .select("rating")
        .eq("course_id", Number(courseId));
      if (ratings && ratings.length > 0) {
        const avg =
          ratings.reduce((acc, curr) => acc + curr.rating, 0) /
          ratings.length;
        setRatingStats({ avg, total: ratings.length });
      }
    } catch (err: any) {
      console.error("❌ Error Fetch:", err.message);
      setError(err.message || "Failed to load course details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManagementData();
  }, [courseId]);

  return {
    course,
    loading,
    error,
    ratingStats,
    refresh: fetchManagementData,
  };
}