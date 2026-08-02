import { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router";
import {
  Brain,
  Home,
  BookOpen,
  GraduationCap,
  Award,
  LogOut,
  User,
} from "lucide-react";
import { Button } from "../../components/Button";
import { getSupabaseClient } from "/src/utils/supabase-client";
import { NavbarSection } from "../../components/landinghome/NavbarSection";

export default function StudentDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("beranda");

  useEffect(() => {
    const path = location.pathname;

    // Cukup atur Tab mana yang aktif berdasarkan URL
    if (path.includes("/student/home")) {
      setActiveTab("beranda");
    } else if (
      path.includes("/student/mycourse") ||
      path === "/student"
    ) {
      setActiveTab("my-course");
    } else if (path.includes("/student/course/")) {
      setActiveTab("learning");
    } else if (path.includes("/student/my-certificates")) {
      setActiveTab("certification");
    }
  }, [location.pathname]); // Pantau perubahan path

  const handleLogout = async () => {
    try {
      const supabase = getSupabaseClient();
      await supabase.auth.signOut();
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const navigateTo = (tab: string, path: string) => {
    setActiveTab(tab);
    navigate(path);
  };

  return (
    <div className="min-h-screen bg-background">
      <NavbarSection isStudent={true} />

      <main className="w-full">
        <Outlet />
      </main>
    </div>
  );
}