import { useState, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";

interface Category {
  cat_id: number;
  cat_name: string;
  description: string;
  created_at: string;
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (sessionId) {
      fetchCategories();
    } else {
      setLoading(false);
    }
  }, []);

  async function fetchCategories() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("cat_id", { ascending: true });

      if (error) throw error;
      setCategories(data || []);
    } catch (error: any) {
      console.error("Error fetching categories:", error);
      setError("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError("");

      if (editingCategory) {
        const { error } = await supabase
          .from("categories")
          .update({
            cat_name: formData.name,
            description: formData.description,
          })
          .eq("cat_id", editingCategory.cat_id);
        if (error) throw error;
        setSuccess("Category updated successfully!");
      } else {
        const { error } = await supabase
          .from("categories")
          .insert([
            {
              cat_name: formData.name,
              description: formData.description,
            },
          ]);
        if (error) throw error;
        setSuccess("Category created successfully!");
      }

      setShowModal(false);
      setEditingCategory(null);
      setFormData({ name: "", description: "" });
      fetchCategories();
      setTimeout(() => setSuccess(""), 3000);
    } catch (error: any) {
      setError("Failed to save: " + error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    if (
      !confirm(
        "Delete this category? Related courses might be affected.",
      )
    )
      return;

    try {
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("cat_id", id);
      if (error) throw error;

      setSuccess("Category deleted successfully!");
      fetchCategories();
      setTimeout(() => setSuccess(""), 3000);
    } catch (error: any) {
      setError("Failed to delete category: " + error.message);
    }
  }

  function handleEdit(category: Category) {
    setEditingCategory(category);
    setFormData({
      name: category.cat_name,
      description: category.description || "",
    });
    setShowModal(true);
  }

  const filteredCategories = categories.filter((cat) =>
    cat.cat_name
      .toLowerCase()
      .includes(searchTerm.toLowerCase()),
  );

  return {
    categories,
    loading,
    showModal,
    setShowModal,
    editingCategory,
    setEditingCategory,
    formData,
    setFormData,
    searchTerm,
    setSearchTerm,
    success,
    setSuccess,
    error,
    setError,
    handleSubmit,
    handleDelete,
    handleEdit,
    filteredCategories,
  };
}