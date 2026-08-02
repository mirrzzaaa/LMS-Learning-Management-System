import { projectId, publicAnonKey } from "/utils/supabase/info";
import { createClient } from "@supabase/supabase-js";

const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-21787a85`;

export const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage,
    },
  },
);

// --- COMPATIBILITY HELPERS ---
export const getSupabaseClient = () => supabase;
export const getAuthToken = () =>
  localStorage.getItem("session_id");
export const setAuthToken = (token: string) =>
  localStorage.setItem("session_id", token);
export const removeAuthToken = () => {
  localStorage.removeItem("session_id");
  supabase.auth.signOut();
};

// --- API CALL UTAMA ---
// --- API CALL UTAMA ---
export async function apiCall(
  endpoint: string,
  options: RequestInit = {},
) {
  // 1. Ambil session paling fresh dari SDK Supabase
  const {
    data: { session },
  } = await supabase.auth.getSession();

  // 2. Ambil token. Jika session kosong, coba ambil dari localStorage sebagai cadangan
  const accessToken =
    session?.access_token || localStorage.getItem("session_id");

  if (!accessToken) {
    console.error("❌ No access token found");
    throw new Error("UNAUTHORIZED");
  }

  // 3. Gabungkan Header: apikey (Pintu Masuk) + Authorization (KTP User)
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    apikey: publicAnonKey, // <--- Izin masuk Gateway Supabase
    Authorization: `Bearer ${accessToken}`, // <--- Izin masuk Logic Hono
    ...options.headers,
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      const errorBody = await response.json().catch(() => ({}));
      console.error("❌ 401 Unauthorized:", errorBody);
      throw new Error("UNAUTHORIZED");
    }

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ error: "Request failed" }));
      throw new Error(
        errorData.error ||
          `HTTP error! status: ${response.status}`,
      );
    }

    return response.json();
  } catch (error: any) {
    console.error(
      `❌ API Call Error (${endpoint}):`,
      error.message,
    );
    throw error;
  }
}

// NOTE: Still requires the public anon key for Supabase Edge Functions
export async function publicApiCall(
  endpoint: string,
  options: RequestInit = {},
) {
  if (import.meta.env.DEV) {
    console.log("🌐 Public API Call:", {
      endpoint,
      fullUrl: `${API_URL}${endpoint}`,
    });
  }

  const isFormData = options.body instanceof FormData;

  const headers: HeadersInit = {
    ...(isFormData
      ? {}
      : { "Content-Type": "application/json" }),
    // Supabase Edge Functions require the anon key even for public endpoints
    Authorization: `Bearer ${publicAnonKey}`,
    ...options.headers,
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    console.log(
      `📡 Response status: ${response.status} ${response.statusText}`,
    );

    if (!response.ok) {
      const errorData = await response
        .json()
        .catch(() => ({ error: "Request failed" }));

      console.error("❌ Public API call failed:", {
        status: response.status,
        statusText: response.statusText,
        errorData,
      });

      throw new Error(
        errorData.error ||
          `HTTP error! status: ${response.status}`,
      );
    }

    const data = await response.json();

    if (import.meta.env.DEV) {
      console.log("✅ Public API call successful:", data);
    }
    return data;
  } catch (error: any) {
    console.error("❌ Public API call exception:", {
      message: error.message,
      endpoint,
      fullUrl: `${API_URL}${endpoint}`,
    });
    throw error;
  }
}