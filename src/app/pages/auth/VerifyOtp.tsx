import { useState, useRef, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";
import {
  useSearchParams,
  useNavigate,
  Link,
} from "react-router";
import { Mail, ArrowLeft, AlertCircle } from "lucide-react";
import { Button } from "../../components/Button";

export default function VerifyOtp() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email") || "";
  const navigate = useNavigate();

  const [otp, setOtp] = useState(new Array(8).fill(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  // Auto-focus kotak pertama saat halaman muncul
  useEffect(() => {
    const timer = setTimeout(() => {
      inputs.current[0]?.focus();
    }, 200);
    return () => clearTimeout(timer);
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    index: number,
  ) => {
    const val = e.target.value;
    // Ambil hanya satu karakter terakhir jika user mengetik cepat
    const lastChar = val.substring(val.length - 1);

    if (!/^\d*$/.test(lastChar)) return; // Hanya angka

    const newOtp = [...otp];
    newOtp[index] = lastChar;
    setOtp(newOtp);

    // Pindah fokus ke depan jika kotak diisi
    if (lastChar && index < 7) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    if (e.key === "Backspace") {
      if (!otp[index] && index > 0) {
        // Jika kotak kosong & pencet backspace, mundur dan hapus kotak sebelumnya
        const newOtp = [...otp];
        newOtp[index - 1] = "";
        setOtp(newOtp);
        inputs.current[index - 1]?.focus();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const data = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .split("")
      .slice(0, 8);
    const newOtp = [...otp];
    data.forEach((char, i) => {
      newOtp[i] = char;
    });
    setOtp(newOtp);
    // Fokus ke kotak terakhir yang terisi atau kotak ke-8
    const focusIdx = data.length < 8 ? data.length : 7;
    inputs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const token = otp.join("");

    if (token.length < 8) {
      setError("Please enter all 8 digits.");
      return;
    }

    setLoading(true);
    const { error: verifyError } =
      await supabase.auth.verifyOtp({
        email,
        token,
        type: "recovery",
      });

    if (verifyError) {
      setError("Invalid code. Please check again.");
      setLoading(false);
    } else {
      navigate("/reset-password");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/10 flex items-center justify-center p-4">
      {/* Lebarin container jadi max-w-xl */}
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <img
            src="https://nortis.ai/_assets/v11/852507f4fce8f7b13785b6046014a0604ec9cfde.png"
            alt="Nortis AI Logo"
            className="h-20 w-auto mx-auto mb-8"
          />
        </div>

        <div className="bg-card rounded-2xl shadow-2xl p-8 md:p-12 border-2 border-border">
          <div className="text-center mb-10">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
              <Mail size={24} />
            </div>
            <h2 className="text-2xl font-semibold mb-2">
              Verify Your Email
            </h2>
            <p className="text-sm text-muted-foreground">
              We've sent an 8-digit code to <br />
              <span className="text-foreground font-medium">
                {email || "your email"}
              </span>
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-destructive/10 border-2 border-destructive/30 rounded-xl flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-destructive" />
              <p className="text-sm text-destructive font-medium">
                {error}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-10">
            {/* Input Grid dengan gap lebih besar dan ukuran lebih lebar */}
            <div
              className="grid grid-cols-8 gap-3 md:gap-4"
              onPaste={handlePaste}
            >
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => (inputs.current[i] = el)}
                  type="text"
                  inputMode="numeric"
                  value={digit}
                  maxLength={1}
                  onChange={(e) => handleChange(e, i)}
                  onKeyDown={(e) => handleKeyDown(e, i)}
                  // Ukuran kotak diperbesar (h-16) dan teks diperbesar (text-2xl)
                  className={`w-full h-14 md:h-16 text-center text-xl md:text-2xl font-bold rounded-xl border-2 transition-all outline-none
                    ${
                      digit
                        ? "border-primary bg-primary/5 text-primary shadow-[0_0_15px_rgba(0,77,64,0.1)]"
                        : "border-border bg-background focus:border-primary"
                    }`}
                />
              ))}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full h-14 text-lg"
              disabled={loading || otp.join("").length < 8}
            >
              {loading ? "Verifying..." : "Verify Code"}
            </Button>
          </form>

          <div className="mt-10 text-center space-y-6">
            <p className="text-sm text-muted-foreground">
              Didn't receive the code?{" "}
              <button
                onClick={() => window.location.reload()}
                className="text-primary font-bold hover:underline"
              >
                Resend
              </button>
            </p>
            <div className="pt-6 border-t border-border">
              <Link
                to="/forgot-password"
                size={16}
                className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-primary"
              >
                <ArrowLeft size={16} /> Change Email Address
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}