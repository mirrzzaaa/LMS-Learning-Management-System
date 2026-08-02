import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  apiCall,
  publicApiCall,
  supabase,
} from "/src/utils/supabase-client";

// IMPORT PATH DISESUAIKAN (Mundur 2 langkah ke root components)
import { NavbarSection } from "../../components/landinghome/NavbarSection";
import { HeroSection } from "../../components/landinghome/HeroSection";
import { StatsSection } from "../../components/landinghome/StatsSection";
import { AdvantagesSection } from "../../components/landinghome/AdvantagesSection";
import { CourseCatalog } from "../../components/landinghome/CourseCatalog";
import { PricingSection } from "../../components/landinghome/PricingSection";
import { FAQSection } from "../../components/landinghome/FAQSection";
import { CTASection } from "../../components/landinghome/CTASection";
import { FooterSection } from "../../components/landinghome/FooterSection";
import { PublicVideoSection } from "../../components/landinghome/PublicVideoSection";

export default function StudentHome() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Ambil session_id dari localStorage
    const sessionId = localStorage.getItem("session_id");

    console.log("🔍 StudentHome Session Check:", {
      hasSessionId: !!sessionId,
      loadingState: loading,
    });

    // 2. Jalankan loadData HANYA jika sessionId ada
    if (sessionId) {
      loadData();
    } else {
      // 3. Jika tidak ada session, arahkan balik ke login biar gak error
      console.warn(
        "⚠️ No Session ID found, redirecting to login...",
      );
      navigate("/login");
    }
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      // Fetch data dashboard student
      const [coursesRes, categoriesRes, enrollmentsRes] =
        await Promise.all([
          publicApiCall("/courses").catch(() => ({
            courses: [],
          })),
          publicApiCall("/categories").catch(() => ({
            categories: [],
          })),
          publicApiCall("/enrollments").catch(() => ({
            enrollments: [],
          })),
        ]);

      const allCourses =
        coursesRes?.courses || coursesRes?.data || [];
      const publishedCourses = allCourses.filter(
        (c: any) => c.status === "published",
      );

      setCourses(publishedCourses);
      setCategories(
        categoriesRes?.categories || categoriesRes?.data || [],
      );
      setEnrollments(
        enrollmentsRes?.enrollments ||
          enrollmentsRes?.data ||
          [],
      );
    } catch (error) {
      console.error("❌ Student Dashboard Fetch Error:", error);
    } finally {
      setLoading(false);
    }
  }

  const getCategoryName = (categoryId: any) => {
    if (!categoryId) return "Uncategorized";
    const category = categories.find(
      (c) => String(c.cat_id) === String(categoryId),
    );
    return category ? category.cat_name : "Uncategorized";
  };

  // 🔥 NEW: Smart Enrollment Handler
  const handleEnrollAction = async (courseId: string) => {
    try {
      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        navigate("/login");
        return;
      }

      // Check if user is already enrolled in this course
      const { data: enrollment } = await supabase
        .from("user_course_progress")
        .select("*")
        .eq("user_id", user.id)
        .eq("course_id", Number(courseId))
        .maybeSingle();

      if (enrollment) {
        // Already enrolled → Go directly to course detail
        navigate(`/student/course/${courseId}`);
      } else {
        // Not enrolled → Go to course summary to join
        navigate(`/student/course-summary/${courseId}`);
      }
    } catch (error) {
      console.error("Error checking enrollment:", error);
      // Fallback to course summary
      navigate(`/student/course-summary/${courseId}`);
    }
  };

  if (loading)
    return (
      <div className="p-20 text-center animate-pulse text-primary font-semibold">
        Loading...
      </div>
    );

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* 2. Hero Section */}
      <HeroSection />

      {/* 3. Stats Section */}
      <StatsSection />

      {/* 4. Advantages Section */}
      <AdvantagesSection />

      {/* 5. Course Catalog */}
      <CourseCatalog
        courses={courses}
        loading={loading}
        getCategoryName={getCategoryName}
        onEnrollAction={handleEnrollAction}
      />

      <PublicVideoSection />

      {/* 6. Pricing Section */}
      <PricingSection />

      {/* 7. FAQ Section */}
      <FAQSection />

      {/* 8. CTA Section - isStudent={true} */}
      <CTASection isStudent={true} />

      {/* 9. Footer */}
      <FooterSection />
    </div>
  );
}