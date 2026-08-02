import { useState, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";
import { useNavigate, Link } from "react-router";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { Button } from "../../components/Button";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        navigate("/forgot-password");
      }
    });
  }, [navigate]);

  const getStrength = (pw: string) => {
    if (pw.length === 0) return 0;
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  };

  const strengthScore = getStrength(password);
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][
    strengthScore
  ];
  const strengthColor = [
    "",
    "bg-red-400",
    "bg-yellow-400",
    "bg-blue-400",
    "bg-emerald-500",
  ][strengthScore];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({
      password,
    });
    setLoading(false);

    if (error) {
      setError(error.message);
    } else {
      setSuccess(true);
      setTimeout(async () => {
        await supabase.auth.signOut();
        navigate("/login");
      }, 2500);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-8">
            <img
              src="https://nortis.ai/_assets/v11/852507f4fce8f7b13785b6046014a0604ec9cfde.png"
              alt="Nortis AI Logo"
              className="h-20 md:h-24 w-auto object-contain transition-transform hover:scale-105 duration-300"
            />
          </div>
        </div>

        {/* Card Section */}
        <div className="bg-card rounded-2xl shadow-2xl p-8 border-2 border-border relative overflow-hidden">
          {!success ? (
            <>
              <div className="text-center mb-8">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
                  <ShieldCheck size={24} />
                </div>
                <h2 className="text-2xl font-semibold mb-2">
                  New Password
                </h2>
                <p className="text-sm text-muted-foreground">
                  Set a strong password to secure your Nortis AI
                  account.
                </p>
              </div>

              {error && (
                <div className="mb-6 p-4 bg-destructive/10 border-2 border-destructive/30 rounded-xl flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-destructive font-medium">
                    {error}
                  </p>
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="space-y-6"
              >
                {/* New Password */}
                <div>
                  <label className="block text-sm font-semibold mb-2 text-foreground">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      placeholder="At least 8 characters"
                      className="w-full pl-11 pr-12 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-muted rounded-md text-muted-foreground transition-colors"
                    >
                      {showPassword ? (
                        <Eye size={18} />
                      ) : (
                        <EyeOff size={18} />
                      )}
                    </button>
                  </div>

                  {/* Strength bar */}
                  {password.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                              i <= strengthScore
                                ? strengthColor
                                : "bg-muted"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Strength:{" "}
                        <span className="text-foreground">
                          {strengthLabel}
                        </span>
                      </p>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-sm font-semibold mb-2 text-foreground">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      type={showConfirm ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      placeholder="Repeat your password"
                      className={`w-full pl-11 pr-12 py-3 bg-background border-2 rounded-xl focus:outline-none focus:ring-2 transition-all text-sm
                        ${
                          confirmPassword &&
                          confirmPassword !== password
                            ? "border-destructive/50 focus:ring-destructive/20"
                            : "border-border focus:ring-primary/20 focus:border-primary"
                        }`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirm(!showConfirm)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-muted rounded-md text-muted-foreground transition-colors"
                    >
                      {showConfirm ? (
                        <Eye size={18} />
                      ) : (
                        <EyeOff size={18} />
                      )}
                    </button>
                  </div>
                  {confirmPassword &&
                    confirmPassword !== password && (
                      <p className="text-[11px] text-destructive mt-1.5 font-medium ml-1">
                        Passwords do not match
                      </p>
                    )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={loading || strengthScore < 2}
                >
                  {loading ? "Updating..." : "Update Password"}
                </Button>
              </form>
            </>
          ) : (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-600">
                <CheckCircle2 size={32} />
              </div>
              <h2 className="text-2xl font-semibold mb-2">
                Success!
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Your password has been reset successfully.{" "}
                <br />
                Redirecting you to login...
              </p>
            </div>
          )}

          {!success && (
            <div className="mt-8 text-center border-t border-border pt-6">
              <button
                onClick={() => navigate("/login")}
                className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mx-auto group"
              >
                <ArrowLeft
                  size={16}
                  className="group-hover:-translate-x-1 transition-transform"
                />
                Back to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}