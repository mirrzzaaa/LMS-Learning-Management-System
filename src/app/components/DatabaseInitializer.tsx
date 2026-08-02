import { useEffect, useState } from"react";
import { publicAnonKey, projectId } from"/utils/supabase/info";

export function DatabaseInitializer() {
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function initializeDatabase() {
      // Check if already initialized
      const isInitialized =
        localStorage.getItem("db_initialized");
      if (isInitialized) {
        console.log("Database already initialized");
        setInitialized(true);
        return;
      }

      try {
        console.log(" Initializing database with seed data...");
        console.log(
" API URL:",
          `https://${projectId}.supabase.co/functions/v1/make-server-21787a85/seed`,
        );

        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-21787a85/seed`,
          {
            method:"POST",
            headers: {
"Content-Type":"application/json",
              Authorization: `Bearer ${publicAnonKey}`,
            },
          },
        );

        if (response.ok) {
          const data = await response.json();
          console.log(
"✅ Database initialized successfully:",
            data,
          );
          localStorage.setItem("db_initialized","true");
          setInitialized(true);
        } else {
          const errorText = await response.text();
          console.error(
"❌ Failed to initialize database:",
            response.status,
            errorText,
          );
          setError(
            `Failed to initialize database: ${response.status}`,
          );
        }
      } catch (error) {
        console.error("❌ Error initializing database:", error);
        setError(
          error instanceof Error
            ? error.message
            :"Unknown error",
        );
      }
    }

    initializeDatabase();
  }, []);

  // Show error notification if initialization fails
  if (error) {
    return (
      <div className="fixed bottom-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded shadow-lg z-50 max-w-md">
        <strong className="font-semibold">Database Error: </strong>
        <span className="block sm:inline">{error}</span>
        <button
          onClick={() => {
            localStorage.removeItem("db_initialized");
            window.location.reload();
          }}
          className="mt-2 underline text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  return null; // This component doesn't render anything
}