import { ReactNode, useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import {
  BookOpen,
  GraduationCap,
  Users,
  LogOut,
  Search,
  Menu,
  X,
  Wallet,
  BarChart3,
  Home,
  FolderOpen,
  MessageSquare,
  CheckCircle,
  User,
  Clapperboard,
  Crown,
  HelpCircle,
} from "lucide-react";
import { Button } from "./Button";
import { supabase } from "/src/utils/supabase-client";
// Make sure this path is correct according to your folder structure
import NortisLogo from "./NortisLogo";

interface DashboardLayoutProps {
  children: ReactNode;
  role: "student" | "mentor" | "admin";
}

export function DashboardLayout({
  children,
  role,
}: DashboardLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] =
    useState(false); // New state for Desktop/Universal Hide

  useEffect(() => {
    loadUserAndProfile();
    const handleProfileUpdate = () => {
      loadUserAndProfile();
    };
    window.addEventListener(
      "profile-updated",
      handleProfileUpdate,
    );
    return () => {
      window.removeEventListener(
        "profile-updated",
        handleProfileUpdate,
      );
    };
  }, []);

  async function loadUserAndProfile() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setUser(user);
    if (user) {
      const { data: profileData } = await supabase
        .from("users")
        .select("name")
        .eq("user_id", user.id)
        .single();
      if (profileData) {
        setProfile(profileData);
      }
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    localStorage.removeItem("session_id");
    navigate("/");
  }

  const getNavItems = () => {
    switch (role) {
      case "student":
        return [
          { path: "/student", icon: Home, label: "My Courses" },
          {
            path: "/student/learning",
            icon: BookOpen,
            label: "Learning",
          },
          {
            path: "/student/certification",
            icon: GraduationCap,
            label: "Certificates",
          },
        ];
      case "mentor":
        return [
          { path: "/mentor", icon: BookOpen, label: "Courses" },
          {
            path: "/mentor/public-videos",
            icon: Clapperboard,
            label: "Public Video Library",
          },
          {
            path: "/mentor/profile",
            icon: User,
            label: "Profile",
          },
        ];
      case "admin":
        return [
          {
            path: "/admin",
            icon: BarChart3,
            label: "Overview",
          },
          {
            path: "/admin/courses",
            icon: BookOpen,
            label: "Course Management",
          },
          {
            path: "/admin/public-videos",
            icon: Clapperboard,
            label: "Public Video",
          },
          {
            path: "/admin/content-approval",
            icon: CheckCircle,
            label: "Approval",
          },
          {
            path: "/admin/users",
            icon: Users,
            label: "User Management",
          },
          {
            path: "/admin/categories-management",
            icon: FolderOpen,
            label: "Categories",
          },
          {
            path: "/admin/membership-plans",
            icon: Crown,
            label: "Membership Plans",
          },
          {
            path: "/admin/financial",
            icon: Wallet,
            label: "Financial",
          },
          {
            path: "/admin/faq",
            icon: HelpCircle,
            label: "FAQ Management",
          },
          /* NOTE: AI Logs menu temporarily commented because feature is still in development */
          // { path: "/admin/ai-logs", icon: MessageSquare, label: "AI Logs" },
          {
            path: "/admin/profile",
            icon: User,
            label: "Profile",
          },
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  return (
    <div className="min-h-screen bg-background flex overflow-hidden">
      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-sidebar text-sidebar-foreground transform transition-all duration-300 ease-in-out overflow-hidden
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        ${isSidebarCollapsed ? "lg:w-0 lg:opacity-0 lg:-translate-x-full" : "lg:w-74 lg:opacity-100 lg:translate-x-0"}`}
      >
        {/* Add min-w here so sidebar content doesn't collapse during transition */}
        <div className="flex flex-col h-full border-r border-sidebar-border shadow-xl min-w-[18.5rem]">
          <div className="p-6 border-b border-sidebar-border">
            {/* 🔥 STRUKTUR BARU: Cukup satu kontainer untuk logo landscape */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-start">
                <img
                  src="https://nortis.ai/_assets/v11/4f1786c5f80d767f3e1b734a5857f13b1618ea9b.png"
                  alt="Nortis AI Logo"
                  /* h-12 atau h-14 biasanya pas untuk sidebar agar teks Nortis AI-nya terbaca jelas */
                  className="h-12 w-auto object-contain"
                />
              </div>

              {/* Label Role Portal ditaruh di bawah logo agar tetap rapi */}
              <p className="text-[10px] font-semibold text-slate/900 tracking-[0.2em] mt-2 ml-1">
                {role} Portal
              </p>
            </div>
          </div>

          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => {
                    navigate(item.path);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50"}`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-sidebar-border">
            <Button
              variant="ghost"
              className="w-full flex flex-row items-center justify-start text-sidebar-foreground hover:bg-destructive/10 hover:text-destructive transition-all px-4 py-3 gap-3"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5 shrink-0" />
              <span className="font-medium whitespace-nowrap">
                Logout
              </span>
            </Button>
          </div>
        </div>
      </aside>

      {/* CONTENT AREA */}
      <div
        className={`flex flex-col flex-1 min-h-screen transition-all duration-300 ease-in-out ${isSidebarCollapsed ? "lg:pl-0" : "lg:pl-74"}`}
      >
        <header className="sticky top-0 z-40 bg-card border-b border-border shadow-sm">
          <div className="px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              {/* UNIVERSAL BUTTON (MOBILE/TABLET/DESKTOP) */}
              <div className="flex items-center gap-4 flex-1">
                <button
                  onClick={() => {
                    // If on mobile (< 1024px), toggle mobile sidebar
                    if (window.innerWidth < 1024) {
                      setSidebarOpen(!sidebarOpen);
                    } else {
                      // If on desktop, toggle collapse
                      setIsSidebarCollapsed(
                        !isSidebarCollapsed,
                      );
                    }
                  }}
                  className="p-2 rounded-lg hover:bg-muted transition-colors text-foreground/70"
                >
                  {/* Dynamic icon: If mobile sidebar is open or desktop is closed, show Menu */}
                  {window.innerWidth < 1024 && sidebarOpen ? (
                    <X className="w-6 h-6" />
                  ) : (
                    <Menu className="w-6 h-6" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3 pl-4 border-l border-border">
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-semibold">
                      {profile?.name ||
                        user?.user_metadata?.name ||
                        "User"}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-black shadow-inner uppercase">
                    {
                      (profile?.name ||
                        user?.user_metadata?.name ||
                        "U")[0]
                    }
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 bg-slate-50/50 p-4 sm:p-6 lg:p-8 min-h-screen">
          <div className="w-full max-w-none mx-auto">
            {children}
          </div>
        </main>
      </div>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}