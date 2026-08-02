import { motion, AnimatePresence } from "motion/react";
import {
  LogOut,
  User,
  BookOpen,
  Award,
  Home,
  Crown,
} from "lucide-react";
import { Button } from "../Button";
import { useNavigate, useLocation } from "react-router";
import { useState, useEffect } from "react";
import { getSupabaseClient } from "/src/utils/supabase-client";

interface NavbarProps {
  isStudent?: boolean;
}

export function NavbarSection({
  isStudent = false,
}: NavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [userName, setUserName] = useState("Guest");
  const [userInitial, setUserInitial] = useState("u");
  const [membershipStatus, setMembershipStatus] =
    useState("Free");

  useEffect(() => {
    const supabase = getSupabaseClient();
    let channel: any;

    async function getUserData() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          const { data: profile } = await supabase
            .from("users")
            .select("name, membership_status")
            .eq("user_id", user.id)
            .single();

          const name =
            profile?.name ||
            user.user_metadata?.full_name ||
            user.email?.split("@")[0] ||
            "user";
          setUserName(name);
          setUserInitial(name.charAt(0).toUpperCase());
          if (profile)
            setMembershipStatus(profile.membership_status);

          // 🔥 Realtime listener: name + membership_status sekaligus
          channel = supabase
            .channel(`public:users:navbar-${user.id}`)
            .on(
              "postgres_changes",
              {
                event: "UPDATE",
                schema: "public",
                table: "users",
                filter: `user_id=eq.${user.id}`,
              },
              (payload) => {
                // Update membership status
                if (payload.new.membership_status) {
                  setMembershipStatus(
                    payload.new.membership_status,
                  );
                }

                // 🔥 Update nama & initial secara realtime
                if (payload.new.name) {
                  setUserName(payload.new.name);
                  setUserInitial(
                    payload.new.name.charAt(0).toUpperCase(),
                  );
                }
              },
            )
            .subscribe();
        }
      } catch (error) {
        console.error("Error fetching user:", error);
      }
    }

    getUserData();

    // 🔥 Tangkap custom event "profile-updated" dari halaman profile settings
    // Ini jaga-jaga kalau realtime Supabase ada delay
    const handleProfileUpdate = async () => {
      const supabase = getSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("users")
          .select("name, membership_status")
          .eq("user_id", user.id)
          .single();
        if (profile?.name) {
          setUserName(profile.name);
          setUserInitial(profile.name.charAt(0).toUpperCase());
        }
        if (profile?.membership_status) {
          setMembershipStatus(profile.membership_status);
        }
      }
    };

    window.addEventListener(
      "profile-updated",
      handleProfileUpdate,
    );

    return () => {
      if (channel) supabase.removeChannel(channel);
      window.removeEventListener(
        "profile-updated",
        handleProfileUpdate,
      );
    };
  }, []);

  const isActive = (path: string) => {
    if (path === "/student/home") {
      return (
        location.pathname === "/student/home" ||
        location.pathname === "/student" ||
        location.pathname === "/student/"
      );
    }
    return location.pathname === path;
  };

  const handleLogout = async () => {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    navigate("/login");
  };

  const navLinks = [
    { name: "Home", path: "/student/home", icon: Home },
    {
      name: "My Courses",
      path: "/student/mycourse",
      icon: BookOpen,
    },
    {
      name: "My Certificates",
      path: "/student/my-certificates",
      icon: Award,
    },
  ];

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 100 }}
      className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-slate-100"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
        <div className="flex items-center justify-between">
          <motion.div
            className="flex items-center gap-3 cursor-pointer"
            whileHover={{ scale: 1.02 }}
            onClick={() =>
              navigate(isStudent ? "/student/home" : "/")
            }
          >
            <img
              src="https://qwylaetghgoiqvggumrj.supabase.co/storage/v1/object/public/assets/NORTISAI-PAHLAWAN-AIMU%20LOGO.png"
              alt="Nortis AI Logo"
              className="h-14 md:h-14 w-auto object-contain"
            />
          </motion.div>

          {isStudent && (
            <nav className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <button
                  key={link.path}
                  onClick={() => navigate(link.path)}
                  className={`relative flex items-center gap-2 text-lg font-medium transition-all hover:text-primary ${
                    isActive(link.path)
                      ? "text-primary"
                      : "text-slate-600"
                  }`}
                >
                  <link.icon className="w-5 h-5" />
                  {link.name}
                  {isActive(link.path) && (
                    <motion.div
                      layoutId="activeNav"
                      className="absolute -bottom-[21px] -left-3 -right-5 h-1 bg-primary rounded-full"
                    />
                  )}
                </button>
              ))}
            </nav>
          )}

          <div className="flex items-center gap-4">
            {!isStudent ? (
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  className="text-slate-700 border border-slate-400 text-sm font-medium px-6"
                  onClick={() => navigate("/login")}
                >
                  Login
                </Button>
                <Button
                  variant="primary"
                  className="shadow-md shadow-primary/10 text-sm font-medium px-6"
                  onClick={() => navigate("/register")}
                >
                  Register
                </Button>
              </div>
            ) : (
              <div className="relative">
                <motion.div
                  className="flex items-center gap-3 bg-slate-50 p-1.5 pr-4 rounded-full cursor-pointer hover:bg-slate-100 transition-all border border-slate-200"
                  onClick={() =>
                    setIsProfileOpen(!isProfileOpen)
                  }
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="relative">
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center border border-primary/20">
                      <span className="text-white font-medium text-xs uppercase">
                        {userInitial}
                      </span>
                    </div>

                    {membershipStatus === "Premium" && (
                      <div className="absolute -top-1.5 -left-1.5 drop-shadow-sm">
                        <Crown
                          size={12}
                          className="text-amber-500 fill-amber-500"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-start leading-none hidden sm:flex">
                    <span className="text-sm font-semibold text-slate-800">
                      {userName}
                    </span>
                    {membershipStatus === "Premium" && (
                      <span className="text-[8px] font-medium text-amber-600">
                        Premium member
                      </span>
                    )}
                  </div>
                </motion.div>

                <AnimatePresence>
                  {isProfileOpen && (
                    <motion.div
                      initial={{
                        opacity: 0,
                        y: 10,
                        scale: 0.95,
                      }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute top-14 right-0 w-52 bg-white border border-slate-100 rounded-2xl shadow-xl py-2 z-[60] overflow-hidden"
                    >
                      <div className="px-4 py-2 border-b border-slate-50 mb-1">
                        <p className="text-[10px] font-semibold text-slate-900 tracking-widest">
                          Account
                        </p>
                      </div>
                      <button
                        className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                        onClick={() => {
                          setIsProfileOpen(false);
                          navigate("/student/profile-settings");
                        }}
                      >
                        <User className="w-4 h-4 text-slate-400" />{" "}
                        Profile Settings
                      </button>
                      <div className="h-px bg-slate-100 my-1" />
                      <button
                        className="w-full px-4 py-2.5 text-left text-sm text-red-500 hover:bg-red-50 flex items-center gap-3 transition-colors font-medium"
                        onClick={handleLogout}
                      >
                        <LogOut className="w-4 h-4" /> Logout
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.header>
  );
}