import { useState, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";

export function useMentorProfile(mentorId: string) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // 🔥 PROTEKSI: Jangan fetch kalau mentorId kosong, undefined, atau cuma ""
    if (!mentorId || mentorId === "" || mentorId.length < 10) {
      setLoading(false); // Matikan loading karena emang gak ada yang di-fetch
      return;
    }

    fetchProfile();
  }, [mentorId]);

  async function fetchProfile() {
    try {
      setLoading(true);
      setError(""); // Reset error setiap kali fetch

      const { data, error: fetchError } = await supabase
        .from("mentor_profiles")
        .select(`*, users ( name )`)
        .eq("mentor_id", mentorId)
        .maybeSingle(); // 🔥 Pake maybeSingle() biar gak error kalau data kosong

      if (fetchError) throw fetchError;
      setProfile(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const updateProfile = async (formData: any) => {
    // 🔥 PROTEKSI: Jangan jalan kalau mentorId kosong atau gak valid
    if (!mentorId || mentorId === "") {
      return {
        success: false,
        error: "User ID is not ready yet.",
      };
    }

    try {
      setLoading(true);
      const { error: upsertError } = await supabase
        .from("mentor_profiles")
        .upsert({
          mentor_id: mentorId, // Sekarang udah pasti ada isinya
          ...formData,
          updated_at: new Date().toISOString(),
        });

      if (upsertError) throw upsertError;
      await fetchProfile();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  return {
    profile,
    loading,
    error,
    updateProfile,
    refresh: fetchProfile,
  };
}