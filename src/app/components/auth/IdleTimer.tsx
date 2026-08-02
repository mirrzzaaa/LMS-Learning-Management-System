import {
  useEffect,
  useCallback,
  useState,
  useRef,
} from "react"; // 🔥 FIX 1: Import useRef
import { supabase } from "/src/utils/supabase-client";
import { useNavigate } from "react-router";
import { Alert } from "../ui/Alert";
import { motion, AnimatePresence } from "motion/react";

export const IdleTimer = () => {
  const navigate = useNavigate();
  const [showAlert, setShowAlert] = useState(false);

  // 30 Menit = 30 * 60 detik * 1000 milidetik
  const IDLE_TIME_LIMIT = 30 * 60 * 1000;

  // 🔥 FIX 2: Gunakan useRef untuk menyimpan status alert agar tidak memicu re-run useEffect
  const showAlertRef = useRef(false);

  const handleLogout = useCallback(async () => {
    setShowAlert(true);
    showAlertRef.current = true; // Sinkronkan ke ref

    // Proses logout di background
    await supabase.auth.signOut();
    localStorage.clear();
  }, []);

  const handleCloseAlert = () => {
    setShowAlert(false);
    showAlertRef.current = false; // Sinkronkan ke ref
    navigate("/login");
  };

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const resetTimer = () => {
      if (timer) window.clearTimeout(timer);

      // 🔥 FIX 3: Baca langsung dari ref, sehingga kita tidak perlu memasukkan showAlert ke dependency array
      if (!showAlertRef.current) {
        timer = window.setTimeout(
          handleLogout,
          IDLE_TIME_LIMIT,
        );
      }
    };

    const activities = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
      "click",
    ];

    activities.forEach((event) => {
      window.addEventListener(event, resetTimer);
    });

    resetTimer();

    return () => {
      if (timer) clearTimeout(timer);
      activities.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [handleLogout, IDLE_TIME_LIMIT]); // 🔥 FIX 4: Bersihkan showAlert dari daftar dependency ini!

  return (
    <AnimatePresence>
      {showAlert && (
        <motion.div
          initial={{ opacity: 0, y: -100, x: "-50%" }}
          animate={{ opacity: 1, y: 40, x: "-50%" }}
          exit={{ opacity: 0, y: -100, x: "-50%" }}
          className="fixed top-0 left-1/2 z-[999] w-full max-w-md px-4"
        >
          <Alert variant="info" onClose={handleCloseAlert}>
            Your session has ended due to inactivity for 30
            minutes. Please login again.
          </Alert>
        </motion.div>
      )}
    </AnimatePresence>
  );
};