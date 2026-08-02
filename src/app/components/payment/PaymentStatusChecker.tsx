import { useEffect, useState } from "react";
import { projectId } from "/utils/supabase/info";
import {
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
  AlertCircle,
} from "lucide-react";

interface PaymentStatusCheckerProps {
  orderId: string;
  onStatusChange?: (status: string) => void;
}

export function PaymentStatusChecker({
  orderId,
  onStatusChange,
}: PaymentStatusCheckerProps) {
  const [status, setStatus] = useState<string>("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;

    // Jalankan pengecekan pertama kali
    checkPaymentStatus();

    // Poll setiap 5 detik untuk update real-time
    const interval = setInterval(checkPaymentStatus, 5000);

    return () => clearInterval(interval);
  }, [orderId]);

  const checkPaymentStatus = async () => {
    try {
      // 1. Ambil session_id mentah dari localStorage (Sesuai cara Login kamu)
      const token = localStorage.getItem("session_id");

      if (!token) {
        setError("Sesi berakhir, silakan login ulang");
        setLoading(false);
        return;
      }

      // 2. Panggil Endpoint Status di Edge Function
      // Menggunakan format URL: .../midtrans-pay/status/:orderId
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/midtrans-pay/status/${orderId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            // Kirim token mentah di Authorization header (Hono akan verifikasi ini)
            Authorization: `Bearer ${token}`,
          },
        },
      );

      // Proteksi jika server error atau bukan JSON
      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({}));
        throw new Error(
          errorData.error || "Gagal mengambil status",
        );
      }

      const data = await response.json();

      // 3. Ambil status dari data (mendukung nested object maupun direct status)
      const newStatus =
        data.transaction?.status ||
        data.transaction_status ||
        data.status ||
        "pending";

      setStatus(newStatus);

      if (onStatusChange) {
        onStatusChange(newStatus);
      }

      // 4. Hentikan loading/polling jika sudah final
      const finalStatuses = [
        "settlement",
        "capture",
        "expire",
        "cancel",
        "deny",
      ];
      if (finalStatuses.includes(newStatus)) {
        setLoading(false);
      }

      // Jika berhasil, hilangkan error lama
      setError(null);
    } catch (err: any) {
      console.error("❌ Polling Error:", err.message);
      // Jangan set error global jika masih dalam tahap pending agar UI tidak flicker
      if (status === "pending") {
        setError("Gangguan koneksi, mencoba kembali...");
      }
    } finally {
      setLoading(false);
    }
  };

  // --- UI Helpers ---
  const getStatusIcon = () => {
    if (loading && status === "pending")
      return (
        <Loader2
          className="text-primary animate-spin"
          size={24}
        />
      );

    switch (status) {
      case "settlement":
      case "capture":
        return (
          <CheckCircle className="text-emerald-500" size={24} />
        );
      case "pending":
        return <Clock className="text-yellow-500" size={24} />;
      case "deny":
      case "failed":
      case "expire":
      case "cancel":
        return <XCircle className="text-red-500" size={24} />;
      default:
        return (
          <Loader2
            className="text-primary animate-spin"
            size={24}
          />
        );
    }
  };

  const getStatusText = () => {
    switch (status) {
      case "settlement":
      case "capture":
        return "Pembayaran Berhasil";
      case "pending":
        return "Menunggu Pembayaran";
      case "deny":
      case "expire":
      case "cancel":
        return "Pembayaran Gagal/Kadaluarsa";
      default:
        return "Memproses Status...";
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "settlement":
      case "capture":
        return "text-emerald-500";
      case "pending":
        return "text-yellow-500";
      case "deny":
      case "expire":
      case "cancel":
        return "text-red-500";
      default:
        return "text-primary";
    }
  };

  return (
    <div className="p-6 bg-card border-2 border-border rounded-2xl shadow-sm transition-all duration-300">
      <div className="flex items-center gap-4">
        <div className="flex-shrink-0">{getStatusIcon()}</div>

        <div className="flex-1">
          <p className="text-[10px] font-semibold tracking-widest text-muted-foreground mb-1">
            Real-time Payment Tracker
          </p>
          <p
            className={`text-lg font-semibold tracking-tight ${getStatusColor()}`}
          >
            {getStatusText()}
          </p>

          {error && status === "pending" && (
            <div className="flex items-center gap-1 mt-1 text-red-500">
              <AlertCircle size={10} />
              <p className="text-[9px] font-semibold">{error}</p>
            </div>
          )}

          <p className="text-[10px] text-muted-foreground mt-1 font-mono opacity-60">
            ORDER_ID: {orderId}
          </p>
        </div>
      </div>

      {/* Progress Bar Sederhana jika pending */}
      {status === "pending" && (
        <div className="mt-4 w-full h-1 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-yellow-500 animate-progress-indeterminate"></div>
        </div>
      )}
    </div>
  );
}