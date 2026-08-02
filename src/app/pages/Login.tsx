import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Button } from "../components/Button";
import {
  Brain,
  Mail,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  supabase,
  setAuthToken,
} from "/src/utils/supabase-client";
import NortisLogo from "../components/NortisLogo";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // 🔥 PERBAIKAN: useEffect harus di luar handleSubmit (Top Level)
  // Ini fungsi buat nangkep otomatis login dari link konfirmasi email
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === "SIGNED_IN" && session) {
          setLoading(true);
          try {
            const { data: profile } = await supabase
              .from("users")
              .select("role_id")
              .eq("user_id", session.user.id)
              .single();

            if (profile?.role_id === 1) navigate("/admin");
            else if (profile?.role_id === 2)
              navigate("/mentor");
            else navigate("/student/home");
          } catch (err) {
            console.error("Redirect error:", err);
          } finally {
            setLoading(false);
          }
        }
      },
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (authError) throw authError;

      if (!authData.session || !authData.user) {
        throw new Error("Login failed");
      }

      const token = authData.session.access_token;
      localStorage.setItem("session_id", token);
      setAuthToken(token);

      await supabase.auth.setSession({
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
      });

      // Ambil data role terbaru dari tabel public.users berdasarkan role_id
      const { data: profile, error: profileError } =
        await supabase
          .from("users")
          .select("role_id")
          .eq("user_id", authData.user.id)
          .single();

      if (profileError) throw profileError;

      // Cek berdasarkan ID (1: admin, 2: mentor, 3: student)
      if (profile.role_id === 1) {
        navigate("/admin");
      } else if (profile.role_id === 2) {
        navigate("/mentor");
      } else {
        navigate("/student/home");
      }
    } catch (error: any) {
      setError(
        error.message ||
          "Login failed. Please check your credentials.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-8">
            <img
              src="https://nortis.ai/_assets/v11/852507f4fce8f7b13785b6046014a0604ec9cfde.png"
              alt="Nortis AI Logo"
              className="h-20 md:h-24 w-auto object-contain transition-transform hover:scale-105 duration-300"
            />
          </div>
          <p className="text-muted-foreground">
            Welcome back! Please login to your account
          </p>
        </div>

        <div className="bg-card rounded-2xl shadow-2xl p-8 border-2 border-border">
          <h2 className="text-2xl font-bold mb-6 text-center">
            Login
          </h2>

          {error && (
            <div className="mb-6 p-4 bg-destructive/10 border-2 border-destructive/30 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive font-medium">
                {error}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                  placeholder="your.email@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-12 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-muted rounded-md transition-colors"
                >
                  {showPassword ? (
                    <Eye className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-semibold"></label>
              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
                className="text-[11px] font-regular text-slate/600 hover:underline tracking-wider"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              {/* Input password kamu di sini */}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Don't have an account?{" "}
              <button
                onClick={() => navigate("/register")}
                className="text-primary font-bold hover:underline"
              >
                Sign up
              </button>
            </p>
          </div>

          <div className="mt-4 text-center">
            <button
              onClick={() => navigate("/")}
              className="text-sm normal-case text-muted-foreground hover:text-foreground transition-colors font-medium"
            >
              ← Back to home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}