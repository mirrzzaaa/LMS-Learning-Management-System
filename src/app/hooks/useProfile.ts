import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";

export function useProfile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [userData, setUserData] = useState({
    name: "",
    email: "",
    phone: "",
    avatar: "",
    roleName: "Student",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    loadUserData();
  }, []);

  async function loadUserData() {
    try {
      setPageLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }

      const { data: dbUser } = await supabase
        .from("users")
        .select(`*, roles ( role_name )`)
        .eq("user_id", user.id)
        .single();

      setUserData({
        user_id: dbUser?.user_id || user.id, // 🔥 TAMBAHKAN INI!
        name: dbUser?.name || user.user_metadata?.name || "",
        email: user.email || "",
        phone: dbUser?.phone_number || "",
        avatar: user.user_metadata?.avatar_url || "",
        roleName: dbUser?.roles?.role_name || "Student",
      });
    } catch (err) {
      setError("Failed to load profile data");
    } finally {
      setPageLoading(false);
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess("");
    setError("");
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("No user found");
      await supabase.auth.updateUser({
        data: { name: userData.name },
      });
      const { error: dbError } = await supabase
        .from("users")
        .update({
          name: userData.name,
          phone_number: userData.phone,
        })
        .eq("user_id", user.id);
      if (dbError) throw dbError;
      setSuccess("Profile updated successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const { error: updateError } =
        await supabase.auth.updateUser(
          { email: userData.email },
          { emailRedirectTo: "https://lms.nortis.ai/login" },
        );

      if (updateError) throw updateError;

      setSuccess(
        "Email update initiated! Please check your new email for confirmation.",
      );
      setTimeout(() => setSuccess(""), 5000);
    } catch (err: any) {
      setError(err.message || "Failed to update email");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      passwordData.newPassword !== passwordData.confirmPassword
    ) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    setSuccess("");
    setError("");
    try {
      const { error: authErr } =
        await supabase.auth.signInWithPassword({
          email: userData.email,
          password: passwordData.currentPassword,
        });
      if (authErr)
        throw new Error("Incorrect current password");
      const { error: updateErr } =
        await supabase.auth.updateUser({
          password: passwordData.newPassword,
        });
      if (updateErr) throw updateErr;
      setSuccess("Password updated successfully!");
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  return {
    userData,
    setUserData,
    passwordData,
    setPasswordData,
    loading,
    pageLoading,
    success,
    error,
    handleUpdateProfile,
    handleUpdateEmail,
    handleUpdatePassword,
    setSuccess,
    setError,
  };
}