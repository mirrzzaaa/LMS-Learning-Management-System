import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../components/Button";
import {
  Mail,
  Lock,
  User,
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { supabase } from "/src/utils/supabase-client";
import { Input } from "../components/ui/Input";

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  // 🔥 Sinkronisasi State Mata
  const [showPw, setShowPw] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: authError } =
        await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name: name,
              role: "student",
            },
          },
        });

      if (authError) throw authError;

      if (data.user) {
        setSuccess(true);
        setError("");
        setTimeout(() => navigate("/login"), 2000);
      }
    } catch (err: any) {
      console.error("Registration error:", err);
      setError(err.message || "Failed to create account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md italic">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-8">
            <img
              src="https://nortis.ai/_assets/v11/852507f4fce8f7b13785b6046014a0604ec9cfde.png"
              alt="Nortis AI Logo"
              className="h-20 md:h-24 w-auto object-contain transition-transform hover:scale-105 duration-300"
            />
          </div>
          <p className="text-muted-foreground font-medium">
            Create your account to start learning
          </p>
        </div>

        <div className="bg-card rounded-2xl shadow-2xl p-8 border-2 border-border">
          <h2 className="text-2xl font-bold mb-6 text-center tracking-tighter">
            Sign Up
          </h2>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 bg-destructive/10 border-2 border-destructive/30 rounded-xl flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-sm text-destructive font-medium">
                  {error}
                </p>
              </motion.div>
            )}

            {success && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mb-6 p-4 bg-green-50 border-2 border-green-200 rounded-xl flex items-start gap-3"
              >
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-green-700 font-bold uppercase leading-none">
                    Account Created!
                  </p>
                  <p className="text-[11px] text-green-600 font-medium mt-1">
                    Redirecting to login page...
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Full Name */}
            <div className="relative">
              <Input
                label="Full Name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                required
                className="pl-11 font-medium"
              />
              <User className="absolute left-3 top-[38px] w-5 h-5 text-muted-foreground z-10" />
            </div>

            {/* Email Address */}
            <div className="relative">
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                required
                className="pl-11 font-medium"
              />
              <Mail className="absolute left-3 top-[38px] w-5 h-5 text-muted-foreground z-10" />
            </div>

            {/* Password */}
            <div className="relative">
              <Input
                label="Password"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                minLength={6}
                className="pl-11 pr-12 font-medium"
              />
              <Lock className="absolute left-3 top-[38px] w-5 h-5 text-muted-foreground z-10" />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-[38px] p-1 hover:bg-muted rounded-md transition-colors z-10"
              >
                {showPw ? (
                  <Eye className="w-5 h-5 text-muted-foreground" />
                ) : (
                  <EyeOff className="w-5 h-5 text-muted-foreground" />
                )}
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full font-bold"
              disabled={loading || success}
            >
              {loading ? "Processing..." : "Create Account"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground font-medium">
              Already have an account?{" "}
              <button
                onClick={() => navigate("/login")}
                className="text-primary font-bold hover:underline"
              >
                Login
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}