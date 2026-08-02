import { useState } from "react";
import { supabase } from "/src/utils/supabase-client";
import { Link, useNavigate } from "react-router";
import {
  Mail,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { Button } from "../../components/Button";
import { Alert } from "../../components/ui/Alert";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [alertConfig, setAlertConfig] = useState<{
    msg: string;
    variant: "error" | "warning" | "success" | "info";
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertConfig(null);
    setLoading(true);

    // Check if email exists in users table
    const { data: userExists } = await supabase
      .from("users")
      .select("user_id")
      .eq("email", email)
      .single();

    if (!userExists) {
      setLoading(false);
      setAlertConfig({
        msg: "No account found with this email address. Please check and try again.",
        variant: "error",
      });
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      email,
      {
        redirectTo: `${window.location.origin}/verify-otp?email=${encodeURIComponent(email)}`,
      },
    );

    setLoading(false);

    if (error) {
      setAlertConfig({ msg: error.message, variant: "error" });
    } else {
      setSent(true);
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
        <div className="bg-card rounded-2xl shadow-2xl p-8 border-2 border-border">
          {!sent ? (
            <>
              <div className="text-center mb-6">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
                  <Lock size={24} />
                </div>
                <h2 className="text-2xl font-semibold mb-2">
                  Forgot Password?
                </h2>
                <p className="text-sm text-muted-foreground">
                  Enter your email address and we'll send you a
                  6-digit verification code.
                </p>
              </div>

              {alertConfig && (
                <div className="mb-6">
                  <Alert
                    variant={alertConfig.variant}
                    onClose={() => setAlertConfig(null)}
                  >
                    {alertConfig.msg}
                  </Alert>
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="space-y-6"
              >
                <div>
                  <label className="block text-sm font-semibold mb-2 text-foreground">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-11 pr-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all text-sm"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={loading}
                >
                  {loading
                    ? "Sending..."
                    : "Send Verification Code"}
                </Button>
              </form>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-600">
                <CheckCircle2 size={32} />
              </div>
              <h2 className="text-2xl font-semibold mb-2">
                Email Sent!
              </h2>
              <p className="text-sm text-muted-foreground mb-8 leading-relaxed">
                We've sent a verification code to <br />
                <span className="text-foreground font-medium">
                  {email}
                </span>
                . <br />
                Please check your inbox.
              </p>

              <Button
                onClick={() =>
                  navigate(
                    `/verify-otp?email=${encodeURIComponent(email)}`,
                  )
                }
                variant="primary"
                size="lg"
                className="w-full"
              >
                Enter OTP Code →
              </Button>
            </div>
          )}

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
        </div>
      </div>
    </div>
  );
}