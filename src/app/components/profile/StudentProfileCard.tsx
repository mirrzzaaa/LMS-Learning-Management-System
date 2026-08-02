import { useState, useEffect } from "react";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import {
  Crown,
  Calendar,
  Globe,
  Infinity as InfinityIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { supabase } from "/src/utils/supabase-client";

export function StudentProfileCard({
  userData: initialUserData,
}: {
  userData: any;
}) {
  // 1. Perbaikan Mapping: Pastikan mapping membership_status (underscore) dari DB benar
  const [userData, setUserData] = useState({
    ...initialUserData,
    membershipStatus:
      initialUserData.membership_status ||
      initialUserData.membershipStatus ||
      "Free",
  });

  // 2. Sinkronisasi jika props dari parent berubah (misal setelah login/refresh)
  useEffect(() => {
    setUserData({
      ...initialUserData,
      membershipStatus:
        initialUserData.membership_status ||
        initialUserData.membershipStatus ||
        "Free",
    });
  }, [initialUserData]);

  // 3. Logika Realtime yang lebih kuat
  useEffect(() => {
    const userId = userData.user_id || userData.id;
    if (!userId) return;

    const userChannel = supabase
      .channel(`realtime-profile-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "users",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          console.log(
            "Status user berubah di database:",
            payload.new,
          );
          setUserData((prev: any) => ({
            ...prev,
            membershipStatus: payload.new.membership_status, // Ambil langsung dari kolom DB
          }));
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "memberships",
          filter: `user_id=eq.${userId}`,
        },
        (payload: any) => {
          console.log("Data membership berubah:", payload.new);
          setUserData((prev: any) => ({
            ...prev,
            membershipExpiry: payload.new?.end_date || null,
          }));
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(userChannel);
    };
  }, [userData.user_id, userData.id]);

  // PENTING: Case sensitive, pastikan string "Premium" sama dengan di database
  const isPremium = userData.membershipStatus === "Premium";

  return (
    <Card
      className={`bg-white rounded-2xl p-8 shadow-l border text-center space-y-6 overflow-hidden relative transition-all duration-500 ${
        isPremium
          ? "border-amber-200 shadow-amber-100"
          : "border-gray"
      }`}
    >
      {/* Dekorasi Premium */}
      {isPremium && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute top-0 right-0 w-24 h-24 bg-amber-400/10 blur-2xl -mr-10 -mt-10"
        />
      )}

      <div className="relative inline-block">
        <motion.div
          animate={isPremium ? { scale: [1, 1.05, 1] } : {}}
          transition={{ duration: 2, repeat: Infinity }}
          className={`w-32 h-32 rounded-full flex items-center justify-center shadow-l border-4 border-white overflow-hidden transition-colors duration-500 uppercase ${
            isPremium
              ? "bg-gradient-to-br from-amber-400 to-yellow-600"
              : "bg-primary"
          }`}
        >
          <span
            className={`text-6xl ${isPremium ? "text-amber-950" : "text-white"}`}
          >
            {userData.name?.charAt(0).toLowerCase() || "u"}
          </span>
        </motion.div>

        {isPremium && (
          <motion.div
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            className="absolute -top-2 -left-2 bg-white rounded-full p-2 shadow-lg border border-amber-200"
          >
            <Crown
              size={24}
              className="text-amber-500 fill-amber-500"
            />
          </motion.div>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl font-semibold text-black normal-case">
          {userData.name || "user"}
        </h2>
        <div className="flex flex-col items-center gap-2">
          <Badge
            variant={isPremium ? "secondary" : "outline"}
            className={
              isPremium
                ? "bg-amber-100 text-amber-700 border-amber-200 font-semibold"
                : ""
            }
          >
            {isPremium ? "Premium Member" : "Free Account"}
          </Badge>

          <p className="text-black/70 text-sm mb-6 normal-case font-mono">
            {userData.email}
          </p>

          <div className="flex items-center gap-2 text-black/60 text-xs font-medium normal-case">
            <Globe className="w-3 h-3 text-secondary" />
            <span>{userData.roleName || "Student"} </span>
          </div>
        </div>
      </div>

      {/* Logic Lifetime: Jika Premium tapi membershipExpiry null, tampilkan Lifetime Access */}
      {isPremium && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="pt-4 border-t border-dashed border-amber-200"
        >
          <div className="flex items-center justify-center gap-2 text-amber-700 text-xs font-semibold tracking-wider">
            {userData.membershipExpiry &&
            new Date(userData.membershipExpiry).getFullYear() <
              2050 ? (
              <>
                <Calendar size={14} />
                <span>
                  Expires:{" "}
                  {new Date(
                    userData.membershipExpiry,
                  ).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </>
            ) : (
              <>
                <InfinityIcon size={14} />
                <span>Lifetime Access</span>
              </>
            )}
          </div>
        </motion.div>
      )}
    </Card>
  );
}