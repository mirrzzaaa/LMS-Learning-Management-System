import { useState, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";
import { useAuth } from "../contexts/AuthContext";

interface Course {
  course_id: number;
  title: string;
  description: string;
  price: number;
  is_free: boolean;
  is_premium: boolean;
  approval_status: string;
  mentor_id: string;
  created_by: string;
  image_url?: string;
  categories?: {
    cat_name: string;
  };
}

// 🔥 PERBAIKAN: Tambah parameter opsional role dan currentUserId
export function useCourses(
  role?: "admin" | "mentor",
  currentUserId?: string,
) {
  const { loading: authLoading } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [filteredCourses, setFilteredCourses] = useState<
    Course[]
  >([]);
  const [allCategories, setAllCategories] = useState<string[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (!authLoading && sessionId) {
      fetchCourses();
      fetchCategories();
    } else if (!authLoading && !sessionId) {
      setLoading(false);
    }
  }, [authLoading, role, currentUserId]); // 🔥 Re-fetch kalau role/user berubah

  useEffect(() => {
    filterCourses();
  }, [courses, searchTerm, statusFilter, categoryFilter]);

  async function fetchCategories() {
    try {
      const { data } = await supabase
        .from("categories")
        .select("cat_name");
      if (data) {
        setAllCategories(data.map((c) => c.cat_name));
      }
    } catch (err) {
      console.error("Gagal ambil master kategori", err);
    }
  }

  async function fetchCourses() {
    try {
      setLoading(true);
      // LOGIKA QUERY:
      let query = supabase
        .from("courses")
        .select("*, categories(cat_name)");

      // FILTER MENTOR: Jika role mentor, hanya ambil kursus milik dia
      if (role === "mentor" && currentUserId) {
        query = query.eq("mentor_id", currentUserId);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;
      setCourses(data || []);
    } catch (error: any) {
      console.error("❌ Failed to retrieve course data:", error);
      setError("Failed to load courses");
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }

  function filterCourses() {
    let filtered = [...courses];
    if (searchTerm && searchTerm.trim() !== "") {
      filtered = filtered.filter(
        (course) =>
          course.title
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          course.description
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()),
      );
    }
    if (statusFilter !== "all") {
      if (statusFilter === "free") {
        filtered = filtered.filter(
          (course) => course.is_free === true,
        );
      } else if (statusFilter === "premium") {
        filtered = filtered.filter(
          (course) => course.is_free === false,
        );
      }
    }
    if (categoryFilter !== "all") {
      filtered = filtered.filter(
        (course) =>
          course.categories?.cat_name === categoryFilter,
      );
    }
    setFilteredCourses(filtered);
  }

  async function handleDelete(courseId: number) {
    if (
      !confirm("Are you sure you want to delete this course?")
    )
      return;
    try {
      const { error } = await supabase
        .from("courses")
        .delete()
        .eq("course_id", courseId);
      if (error) throw error;
      setSuccess("Course deleted successfully!");
      fetchCourses();
      setTimeout(() => setSuccess(""), 3000);
    } catch (error: any) {
      setError(`Failed to delete course: ${error.message}`);
    }
  }

  return {
    courses,
    filteredCourses,
    allCategories,
    loading,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    success,
    setSuccess,
    error,
    setError,
    fetchCourses,
    handleDelete,
  };
}