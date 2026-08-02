import { Outlet } from "react-router";
import ScrollToTop from "./components/ui/ScrollToTop";
import { IdleTimer } from "./components/auth/IdleTimer"; // 🔥 Pastikan path-nya benar sesuai folder lo

export default function Root() {
  return (
    <div className="min-h-screen bg-background">
      <ScrollToTop />
      <IdleTimer />
      <Outlet />
    </div>
  );
}