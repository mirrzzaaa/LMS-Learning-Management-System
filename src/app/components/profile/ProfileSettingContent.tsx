import { useState } from "react";
import { useProfile } from "../../hooks/useProfile";
import { Button } from "../Button";
import {
  User,
  Mail,
  Lock,
  Save,
  Shield,
  Globe,
  Signature as SignatureIcon,
  Upload,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Alert } from "../../components/ui/Alert";
import { Input } from "../../components/ui/Input";
import { useMentorProfile } from "../../hooks/useMentorProfile";
import { MentorProfileCard } from "./MentorProfileCard";
import { useMembership } from "../../hooks/useMembership";
import { StudentProfileCard } from "./StudentProfileCard";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";

export function ProfileSettingContent() {
  const {
    userData,
    setUserData,
    passwordData,
    setPasswordData,
    loading,
    pageLoading,
    success,
    error,
    setSuccess,
    setError,
    handleUpdateProfile,
    handleUpdateEmail,
    handleUpdatePassword,
  } = useProfile();

  const { membershipData } = useMembership();

  const studentDataWithMembership = {
    ...userData,
    membershipStatus: membershipData.status,
    membershipExpiry: membershipData.expiryDate,
  };

  const currentId = userData?.user_id || userData?.id || "";

  // Log this to your console to debug!
  console.log("Current User Data:", userData);
  console.log("Detected ID:", currentId);

  const {
    profile: mentorProfile,
    loading: mentorLoading,
    updateProfile,
  } = useMentorProfile(currentId);

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  if (pageLoading) {
    return <LoadingSpinner fullScreen text="loading..." />;
  }

  return (
    <div className="space-y-8 relative">
      {/* NOTIFIKASI POP-UP MELAYANG */}
      <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 w-full max-w-sm pointer-events-none">
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto shadow-2xl"
            >
              <Alert variant="success">{success}</Alert>
            </motion.div>
          )}

          {error && (
            <motion.div
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto shadow-2xl"
            >
              <Alert variant="error">{error}</Alert>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="text-center">
        <h1 className="text-4xl font-semibold bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent mb-3">
          Profile Settings
        </h1>
        <p className="text-muted-foreground text-lg">
          Manage your account settings and preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Profile Card */}
        <div className="lg:col-span-1 space-y-6">
          {/* 🔥 TAMPILKAN STUDENT CARD JIKA ROLE ADALAH STUDENT */}
          {userData.roleName?.toLowerCase() === "student" && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <StudentProfileCard
                userData={studentDataWithMembership}
              />
            </motion.div>
          )}

          {/* 1. TAMPILKAN CARD BIASA HANYA JIKA admin */}
          {userData.roleName?.toLowerCase() == "admin" && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="lg:col-span-1"
            >
              <div className="bg-white rounded-2xl p-8 shadow-l border border-gray text-center">
                <div className="relative inline-block mb-6">
                  <div className="w-32 h-32 bg-primary rounded-full flex items-center justify-center shadow-l border-4 border-white/20">
                    <span className="text-6xl font-white text-white">
                      {userData.name
                        ?.charAt(0)
                        ?.toUpperCase() || "u"}
                    </span>
                  </div>
                </div>
                <h2 className="text-2xl font-semibold text-black mb-2 normal-case">
                  {userData.name || "user"}
                </h2>
                <p className="text-black/70 text-sm mb-6">
                  {userData.email}
                </p>
                <div className="flex items-center gap-3 text-black text-sm justify-center font-semibold normal-case">
                  <Globe className="w-4 h-4 text-secondary" />
                  <span>
                    {userData.roleName?.toLowerCase()} role
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* 2. TAMPILKAN BRANDING EDITOR HANYA JIKA ROLE MENTOR */}
          {userData.roleName?.toLowerCase() === "mentor" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="space-y-4"
            >
              <MentorProfileCard
                profile={mentorProfile}
                userData={userData}
                onSave={async (newInfo) => {
                  const finalId =
                    userData?.user_id || userData?.id || "";

                  if (!finalId) {
                    setError(
                      "User identification failed. Please refresh the page.",
                    );
                    return;
                  }

                  // 🔥 Panggil updateProfile dengan membawa data newInfo (termasuk avatar_url baru)
                  const result = await updateProfile(newInfo);

                  if (result.success) {
                    setSuccess(
                      "Mentor branding profile updated successfully!",
                    );

                    // Update data local supaya preview-nya bener
                    setUserData((prev) => ({
                      ...prev,
                      avatar_url: newInfo.avatar_url, // 🔥 Sync foto ke card sebelah kalau perlu
                    }));

                    setTimeout(() => setSuccess(""), 3000);
                  } else {
                    setError(
                      result.error ||
                        "Failed to update mentor profile",
                    );
                    setTimeout(() => setError(""), 3000);
                  }
                }}
              />
            </motion.div>
          )}
        </div>

        {/* Right Column - Forms */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Profile Information Form - Pake ui/Input */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-xl border-2 border-border p-8 shadow-l"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                <User className="w-6 h-6 text-primary" />
              </div>
              <h2 className="text-2xl font-semibold">
                Profile Information
              </h2>
            </div>
            <form
              onSubmit={handleUpdateProfile}
              className="space-y-5"
            >
              <Input
                label="Full Name"
                type="text"
                value={userData.name}
                onChange={(e) =>
                  setUserData({
                    ...userData,
                    name: e.target.value,
                  })
                }
                placeholder="Enter your full name"
                required
              />
              <Input
                label="Phone Number"
                type="text"
                inputMode="numeric"
                value={userData.phone}
                onChange={(e) => {
                  const onlyNums = e.target.value.replace(
                    /[^0-9]/g,
                    "",
                  );
                  setUserData({ ...userData, phone: onlyNums });
                }}
                placeholder="Digits only"
              />

              <Button
                type="submit"
                variant="primary"
                disabled={loading}
                className="w-full shadow-lg"
              >
                <Save className="w-4 h-4 mr-2" /> Save Profile
              </Button>
            </form>
          </motion.div>

          {/* 2. Email Address Form - Pake ui/Input */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-xl border-2 border-border p-8 shadow-l"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center">
                <Mail className="w-6 h-6 text-secondary" />
              </div>
              <h2 className="text-2xl font-semibold">
                Email Address
              </h2>
            </div>
            <form
              onSubmit={handleUpdateEmail}
              className="space-y-5"
            >
              <Input
                label="New Email Address"
                type="email"
                value={userData.email}
                onChange={(e) =>
                  setUserData({
                    ...userData,
                    email: e.target.value,
                  })
                }
                placeholder="Enter new email"
                required
              />
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
                className="w-full shadow-lg"
              >
                <Mail className="w-4 h-4 mr-2" /> Update Email
              </Button>
            </form>
          </motion.div>

          {/* 3. Password Settings Form - Pake ui/Input */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-2xl border-2 border-border p-8 shadow-l"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center">
                <Lock className="w-6 h-6 text-red-600" />
              </div>
              <h2 className="text-2xl font-semibold">
                Change Password
              </h2>
            </div>

            <form
              onSubmit={handleUpdatePassword}
              className="space-y-5"
            >
              {/* Current Password */}
              <div className="relative">
                <Input
                  label="Current Password"
                  type={showCurrent ? "text" : "password"}
                  placeholder="********"
                  value={passwordData.currentPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      currentPassword: e.target.value,
                    })
                  }
                  className="pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-4 top-[38px] text-muted-foreground hover:text-primary transition-colors"
                >
                  {showCurrent ? (
                    <Eye size={20} />
                  ) : (
                    <EyeOff size={20} />
                  )}
                </button>
              </div>

              {/* New Password */}
              <div className="relative">
                <Input
                  label="New Password"
                  type={showNew ? "text" : "password"}
                  placeholder="********"
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      newPassword: e.target.value,
                    })
                  }
                  className="pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-4 top-[38px] text-muted-foreground hover:text-primary transition-colors"
                >
                  {showNew ? (
                    <Eye size={20} />
                  ) : (
                    <EyeOff size={20} />
                  )}
                </button>
              </div>

              {/* Confirm Password */}
              <div className="relative">
                <Input
                  label="Confirm New Password"
                  type={showConfirm ? "text" : "password"}
                  placeholder="********"
                  value={passwordData.confirmPassword}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      confirmPassword: e.target.value,
                    })
                  }
                  className="pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-4 top-[38px] text-muted-foreground hover:text-primary transition-colors"
                >
                  {showConfirm ? (
                    <Eye size={20} />
                  ) : (
                    <EyeOff size={20} />
                  )}
                </button>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
                <Shield className="w-4 h-4 inline mr-2" />{" "}
                Password must be at least 6 characters long
              </div>
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
                className="w-full shadow-lg"
              >
                <Lock className="w-4 h-4 mr-2" /> Update
                Password
              </Button>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}