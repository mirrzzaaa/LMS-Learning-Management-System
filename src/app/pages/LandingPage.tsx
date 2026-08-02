import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { Brain } from "lucide-react";
import { Button } from "../components/Button";
import {
  publicApiCall,
  supabase,
} from "/src/utils/supabase-client";
import { motion, AnimatePresence } from "motion/react";

// Import Modular Components dari folder landinghome
import { NavbarSection } from "../components/landinghome/NavbarSection";
import { HeroSection } from "../components/landinghome/HeroSection";
import { StatsSection } from "../components/landinghome/StatsSection";
import { AdvantagesSection } from "../components/landinghome/AdvantagesSection";
import { CourseCatalog } from "../components/landinghome/CourseCatalog";
import { PricingSection } from "../components/landinghome/PricingSection";
import { FAQSection } from "../components/landinghome/FAQSection";
import { CTASection } from "../components/landinghome/CTASection";
import { FooterSection } from "../components/landinghome/FooterSection";
import { PublicVideoSection } from "../components/landinghome/PublicVideoSection";

export default function LandingPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAuthDialog, setShowAuthDialog] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [coursesRes, categoriesRes, plansRes] =
        await Promise.all([
          publicApiCall("/courses"),
          publicApiCall("/categories"),
          publicApiCall("/subscription-plans"),
        ]);

      const allCourses =
        coursesRes.courses || coursesRes.data || [];
      const publishedCourses = allCourses.filter(
        (c: any) => c.status === "published",
      );

      setCourses(publishedCourses);
      setCategories(
        categoriesRes.categories || categoriesRes.data || [],
      );
      setPlans(plansRes.plans || plansRes.data || []);
    } catch (error) {
      console.error("Error loading landing data:", error);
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

  // 🔥 NEW: Handle Enroll - Navigate to Course Summary
  const handleEnrollAction = async (courseId: string) => {
    // Check if user is logged in
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session) {
      // User is logged in, go to StudentCourseSummary
      navigate(`/student/course-summary/${courseId}`);
    } else {
      // User is NOT logged in, go to public CourseSummary
      navigate(`/course-summary/${courseId}`);
    }
  };

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* 1. Navbar */}
      <NavbarSection isStudent={false} />

      {/* 2. Hero Section */}
      <HeroSection />

      {/* 3. Stats Section */}
      <StatsSection />

      {/* 4. Advantages (Why Choose Us) */}
      <AdvantagesSection />

      {/* 5. Course Catalog */}
      <CourseCatalog
        courses={courses}
        loading={loading}
        getCategoryName={getCategoryName}
        onEnrollAction={handleEnrollAction}
      />

      <PublicVideoSection />

      {/* 6. Pricing Plans */}
      <PricingSection plans={plans} />

      <FAQSection />

      {/* 7. Call To Action (Epic Design) */}
      <CTASection isStudent={false} />

      {/* 8. Footer */}
      <FooterSection />

      {/* 9. Auth Required Dialog */}
      <AnimatePresence>
        {showAuthDialog && (
          <motion.div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAuthDialog(false)}
          >
            <motion.div
              className="bg-card rounded-2xl p-8 max-w-md w-full shadow-2xl border border-border"
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: "spring", stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Brain className="w-8 h-8 text-primary-foreground" />
                </div>
                <h3 className="text-2xl font-bold mb-2 text-foreground">
                  Login Required
                </h3>
                <p className="text-muted-foreground">
                  Please login or create an account to explore
                  our premium AI courses.
                </p>
              </div>
              <div className="flex gap-4 mb-4">
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={() => navigate("/login")}
                >
                  Login
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => navigate("/register")}
                >
                  Sign Up
                </Button>
              </div>
              <Button
                variant="ghost"
                className="w-full text-muted-foreground"
                onClick={() => setShowAuthDialog(false)}
              >
                Maybe Later
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}