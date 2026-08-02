import { RouterProvider } from "react-router";
import { router } from "./routes";
import { DatabaseInitializer } from "./components/DatabaseInitializer";
import { AuthProvider } from "./contexts/AuthContext";

export default function App() {
  return (
    <AuthProvider>
      <DatabaseInitializer />
      <div className="min-h-screen bg-background">
        <div className="w-full min-h-screen bg-background">
          <RouterProvider router={router} />
        </div>
      </div>
    </AuthProvider>
  );
}