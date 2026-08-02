import { useState, useEffect } from "react";
import { getSupabaseClient } from "/src/utils/supabase-client";

export function useMembership() {
  const [membershipData, setMembershipData] = useState({
    status: "Free",
    expiryDate: null as string | null,
    loading: true,
  });

  useEffect(() => {
    loadMembershipStatus();
  }, []);

  async function loadMembershipStatus() {
    try {
      const supabase = getSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: membership } = await supabase
        .from("memberships")
        .select("end_date")
        .eq("user_id", user.id)
        .maybeSingle();

      const isActive = membership?.end_date
        ? new Date(membership.end_date) > new Date()
        : false;

      setMembershipData({
        status: isActive ? "Premium" : "Free",
        expiryDate: membership?.end_date || null,
        loading: false,
      });
    } catch (err) {
      console.error("Gagal memuat status keanggotaan:", err);
      setMembershipData((prev) => ({
        ...prev,
        loading: false,
      }));
    }
  }

  return {
    membershipData,
    refreshMembership: loadMembershipStatus,
  };
}