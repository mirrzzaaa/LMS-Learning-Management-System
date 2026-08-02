import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// --- PERBAIKAN 1: SETUP DUA CLIENT (ANON & ADMIN) ---

// Client Standar: Gunakan ANON_KEY untuk operasi umum/user (Patuhi RLS)
const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_ANON_KEY") ?? "",
);

// Client Admin: Gunakan SERVICE_ROLE_KEY hanya untuk fungsi admin/sistem (Bypass RLS)
const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
);

console.log(
  "🚀 Server starting with Supabase URL:",
  Deno.env.get("SUPABASE_URL"),
);

// Enable logger
app.use("*", logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Helper function to verify user authentication
async function verifyUser(authHeader: string | null) {
  console.log(
    "🔐 verifyUser called with header:",
    authHeader
      ? `Bearer ${authHeader.substring(7, 27)}...`
      : "NO HEADER",
  );

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    console.log("❌ No valid authorization header");
    return { error: "No authorization header", user: null };
  }

  const token = authHeader.split(" ")[1];

  if (!token || token.length < 20) {
    console.log("❌ Invalid token format");
    return { error: "Invalid token", user: null };
  }

  try {
    // Gunakan supabase standar untuk verifikasi user
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      console.error("❌ Auth Error Details:", error?.message);
      return { error: "Unauthorized", user: null };
    }

    console.log("✅ User authenticated:", user.id);
    return { error: null, user };
  } catch (err) {
    console.error("❌ Exception in verifyUser:", err);
    return { error: "Auth failed", user: null };
  }
}

// Health check endpoint
app.get("/make-server-21787a85/health", (c) => {
  return c.json({ status: "ok" });
});

// Database test endpoint
app.get("/make-server-21787a85/test-db", async (c) => {
  try {
    const { count, error } = await supabase
      .from("courses")
      .select("*", { count: "exact", head: true });

    if (error) {
      console.error("Database test failed:", error);
      return c.json(
        {
          status: "error",
          error: error.message,
          details: error,
        },
        500,
      );
    }

    return c.json({
      status: "ok",
      message: "Database connection successful",
      courseCount: count,
    });
  } catch (error: any) {
    console.error("Database test exception:", error);
    return c.json(
      {
        status: "error",
        error: error.message,
      },
      500,
    );
  }
});

// ==================== AUTH ROUTES ====================

// Sign up
app.post("/make-server-21787a85/auth/signup", async (c) => {
  try {
    // --- PERBAIKAN 2: PROTEKSI ROLE (Hanya ambil email, password, name) ---
    const { email, password, name } = await c.req.json();
    const assignedRole = "student"; // Paksa role menjadi student

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name || "User Baru",
          role: assignedRole,
          membership_status: "free",
        },
      },
    });

    if (error) {
      console.error("Signup error:", error);
      return c.json({ error: error.message }, 400);
    }

    if (!data.user) {
      return c.json({ error: "Failed to create user" }, 400);
    }

    console.log("User created & Auto-Active:", data.user.email);

    const finalName = name || "User Baru";

    await kv.set(`user:${data.user.id}`, {
      id: data.user.id,
      email: data.user.email,
      name: finalName,
      role: assignedRole,
      membership_status: "free",
      created_at: new Date().toISOString(),
      email_verified: true,
    });

    return c.json({
      user: data.user,
      //session: data.session,
      message: "User created successfully. You can login now!",
    });
  } catch (error) {
    console.error("Signup error:", error);
    return c.json({ error: "Failed to create user" }, 500);
  }
});

// ==================== CATEGORY ROUTES ====================

app.get("/make-server-21787a85/categories", async (c) => {
  try {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("cat_name", { ascending: true });

    if (error) throw error;
    return c.json({ categories: data || [] });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return c.json({ error: "Failed to fetch categories" }, 500);
  }
});

app.post("/make-server-21787a85/categories", async (c) => {
  try {
    const { name, description } = await c.req.json();

    const { data, error } = await supabase
      .from("categories")
      .insert([{ cat_name: name, description }])
      .select()
      .single();

    if (error) throw error;
    return c.json({ category: data });
  } catch (error) {
    console.error("Error creating category:", error);
    return c.json({ error: "Failed to create category" }, 500);
  }
});

// ==================== COURSE ROUTES ====================

app.post(
  "/make-server-21787a85/courses/upload-image",
  async (c) => {
    try {
      const authHeader = c.req.header("Authorization");
      const { error: authError, user } =
        await verifyUser(authHeader);

      if (authError || !user) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const formData = await c.req.formData();
      const file = formData.get("file") as File;

      if (!file) {
        return c.json({ error: "No file provided" }, 400);
      }

      const BUCKET_NAME = "course-assets";
      const fileName = `course-posters/${Date.now()}-${file.name}`;
      const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(fileName, file, {
          contentType: file.type,
          upsert: false,
        });

      if (error) throw error;

      const {
        data: { publicUrl },
      } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(fileName);

      return c.json({ url: publicUrl });
    } catch (error) {
      console.error("Error uploading image:", error);
      return c.json({ error: "Failed to upload image" }, 500);
    }
  },
);

app.get("/make-server-21787a85/courses", async (c) => {
  try {
    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .order("course_id", { ascending: false });

    if (error) {
      return c.json({
        courses: [],
        warning: `Database error: ${error.message}`,
      });
    }
    return c.json({ courses: data || [] });
  } catch (error: any) {
    return c.json({
      courses: [],
      warning: `Server error: ${error.message}`,
    });
  }
});

app.post("/make-server-21787a85/courses", async (c) => {
  try {
    const authHeader = c.req.header("Authorization");
    const { error: authError, user } =
      await verifyUser(authHeader);

    if (authError || !user)
      return c.json({ error: "Unauthorized" }, 401);

    const body = await c.req.json();
    const {
      title,
      description,
      price,
      is_free,
      cat_id,
      image_url,
      mentor_id,
    } = body;

    const { data, error } = await supabase
      .from("courses")
      .insert([
        {
          title,
          description,
          price,
          is_free,
          cat_id,
          image_url,
          mentor_id: mentor_id || user.id,
          created_by: user.id,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return c.json({ course: data });
  } catch (error) {
    return c.json({ error: "Failed to create course" }, 500);
  }
});

app.put("/make-server-21787a85/courses/:id", async (c) => {
  try {
    const authHeader = c.req.header("Authorization");
    const { error: authError, user } =
      await verifyUser(authHeader);
    if (authError || !user)
      return c.json({ error: "Unauthorized" }, 401);

    const id = c.req.param("id");
    const body = await c.req.json();

    const updates = {
      title: body.title,
      description: body.description,
      cat_id: body.cat_id,
      price: body.price,
      is_free: body.is_free,
      mentor_id: body.mentor_id,
      image_url: body.image_url,
      status: body.status,
    };

    Object.keys(updates).forEach(
      (key) =>
        updates[key] === undefined && delete updates[key],
    );

    const { data, error } = await supabase
      .from("courses")
      .update(updates)
      .eq("course_id", id)
      .select()
      .single();

    if (error) throw error;
    return c.json({ course: data });
  } catch (error) {
    return c.json({ error: "Failed to update course" }, 500);
  }
});

app.delete("/make-server-21787a85/courses/:id", async (c) => {
  try {
    const authHeader = c.req.header("Authorization");
    const { error: authError, user } =
      await verifyUser(authHeader);
    if (authError || !user)
      return c.json({ error: "Unauthorized" }, 401);

    const id = parseInt(c.req.param("id"));
    if (isNaN(id)) return c.json({ error: "Invalid ID" }, 400);

    const { error } = await supabase
      .from("courses")
      .delete()
      .eq("course_id", id);
    if (error) throw error;
    return c.json({ message: "Course deleted successfully" });
  } catch (error) {
    return c.json({ error: "Failed to delete course" }, 500);
  }
});

// ==================== ADMIN COURSE DETAIL ====================

app.get(
  "/make-server-21787a85/admin/courses/:courseId/full-details",
  async (c) => {
    try {
      const courseId = parseInt(c.req.param("courseId"));
      const { data: course, error: courseError } =
        await supabase
          .from("courses")
          .select("*")
          .eq("course_id", courseId)
          .single();
      if (courseError)
        return c.json({ error: "Course not found" }, 404);

      const { data: subModules, error: subError } =
        await supabase
          .from("sub_modules")
          .select(`*, lessons (*)`)
          .eq("course_id", courseId)
          .order("order_index", { ascending: true });
      if (subError) throw subError;

      const { data: assessments, error: assError } =
        await supabase
          .from("assessments")
          .select("*")
          .eq("course_id", courseId);
      if (assError) throw assError;

      const fullStructure = subModules.map((module) => ({
        ...module,
        assessments:
          assessments.filter(
            (a) => a.sub_id === module.sub_id,
          ) || [],
      }));

      return c.json({
        data: { ...course, structure: fullStructure },
      });
    } catch (error: any) {
      return c.json({ error: "Internal Server Error" }, 500);
    }
  },
);

app.get(
  "/make-server-21787a85/admin/courses/:courseId/structure",
  async (c) => {
    const courseId = c.req.param("courseId");
    const { data, error } = await supabase
      .from("sub_modules")
      .select("*, lessons(*), assessments(*)")
      .eq("course_id", courseId)
      .order("order_index", { ascending: true });
    if (error) return c.json({ error: error.message }, 500);
    return c.json({ data });
  },
);

app.post(
  "/make-server-21787a85/admin/sub-modules",
  async (c) => {
    const body = await c.req.json();
    const { data, error } = await supabase
      .from("sub_modules")
      .insert([body])
      .select()
      .single();
    return error
      ? c.json({ error: error.message }, 500)
      : c.json({ data });
  },
);

app.put(
  "/make-server-21787a85/admin/sub-modules/:id",
  async (c) => {
    const id = c.req.param("id");
    const updates = await c.req.json();
    const { data, error } = await supabase
      .from("sub_modules")
      .update(updates)
      .eq("sub_id", id)
      .select()
      .single();
    return error
      ? c.json({ error: error.message }, 500)
      : c.json({ data });
  },
);

app.delete(
  "/make-server-21787a85/admin/sub-modules/:id",
  async (c) => {
    const { error } = await supabase
      .from("sub_modules")
      .delete()
      .eq("sub_id", c.req.param("id"));
    return error
      ? c.json({ error: error.message }, 500)
      : c.json({ message: "Deleted" });
  },
);

app.post("/make-server-21787a85/admin/lessons", async (c) => {
  const body = await c.req.json();
  const { data, error } = await supabase
    .from("lessons")
    .insert([body])
    .select()
    .single();
  return error
    ? c.json({ error: error.message }, 500)
    : c.json({ data });
});

app.put(
  "/make-server-21787a85/admin/lessons/:id",
  async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json();
    const { data, error } = await supabase
      .from("lessons")
      .update(body)
      .eq("lesson_id", id)
      .select()
      .single();
    return error
      ? c.json({ error: error.message }, 500)
      : c.json({ data });
  },
);

app.delete(
  "/make-server-21787a85/admin/lessons/:id",
  async (c) => {
    const id = c.req.param("id");
    const { error } = await supabase
      .from("lessons")
      .delete()
      .eq("lesson_id", id);
    return error
      ? c.json({ error: error.message }, 500)
      : c.json({ message: "Deleted" });
  },
);

app.post(
  "/make-server-21787a85/admin/assessments",
  async (c) => {
    try {
      const body = await c.req.json();
      const { questions, ...assessmentData } = body;
      const { data: assessment, error: aError } = await supabase
        .from("assessments")
        .insert([assessmentData])
        .select()
        .single();
      if (aError) return c.json({ error: aError.message }, 500);

      if (questions && questions.length > 0) {
        const questionsWithFk = questions.map((q: any) => ({
          ...q,
          assessment_id: assessment.assessment_id,
        }));
        await supabase
          .from("questions")
          .insert(questionsWithFk);
      }
      return c.json({ data: assessment });
    } catch (err: any) {
      return c.json({ error: err.message }, 500);
    }
  },
);

app.put(
  "/make-server-21787a85/admin/assessments/:id",
  async (c) => {
    try {
      const id = c.req.param("id");
      const body = await c.req.json();
      const { questions, ...assessmentData } = body;
      const { data: assessment, error: aError } = await supabase
        .from("assessments")
        .update(assessmentData)
        .eq("assessment_id", id)
        .select()
        .single();
      if (aError) return c.json({ error: aError.message }, 500);

      if (questions) {
        await supabase
          .from("questions")
          .delete()
          .eq("assessment_id", id);
        if (questions.length > 0) {
          const questionsWithId = questions.map((q: any) => ({
            ...q,
            assessment_id: id,
          }));
          await supabase
            .from("questions")
            .insert(questionsWithId);
        }
      }
      return c.json({ data: assessment });
    } catch (err: any) {
      return c.json({ error: err.message }, 500);
    }
  },
);

app.delete(
  "/make-server-21787a85/admin/assessments/:id",
  async (c) => {
    const id = c.req.param("id");
    await supabase
      .from("questions")
      .delete()
      .eq("assessment_id", id);
    const { error } = await supabase
      .from("assessments")
      .delete()
      .eq("assessment_id", id);
    return error
      ? c.json({ error: error.message }, 500)
      : c.json({ message: "Deleted" });
  },
);

app.get(
  "/make-server-21787a85/admin/courses/:courseId/participants",
  async (c) => {
    const courseId = c.req.param("courseId");
    const { data, error } = await supabase
      .from("user_course_progress")
      .select(`*, users (name, email)`)
      .eq("course_id", courseId);
    if (error) return c.json({ error: error.message }, 500);
    return c.json({ participants: data });
  },
);

// ==================== ENROLLMENT ====================

app.get("/make-server-21787a85/enrollments", async (c) => {
  const { data, error } = await supabase
    .from("user_course_progress")
    .select("*");
  return error
    ? c.json({ error: error.message }, 500)
    : c.json({ enrollments: data || [] });
});

app.post("/make-server-21787a85/enrollments", async (c) => {
  try {
    const authHeader = c.req.header("Authorization");
    const { error: authError, user } =
      await verifyUser(authHeader);
    if (authError || !user)
      return c.json({ error: "Unauthorized" }, 401);
    return c.json({ message: "Berhasil daftar!" });
  } catch (error) {
    return c.json({ error: "Gagal" }, 500);
  }
});

// ==================== PROGRESS ====================

app.get(
  "/make-server-21787a85/progress/:courseId",
  async (c) => {
    const authHeader = c.req.header("Authorization");
    const { error: authError, user } =
      await verifyUser(authHeader);
    if (authError || !user)
      return c.json({ error: "Unauthorized" }, 401);

    const courseId = c.req.param("courseId");
    const progress = await kv.get(
      `progress:${user.id}:${courseId}`,
    );
    return c.json({
      progress: progress || {
        progress_percentage: 0,
        completed_lessons: [],
      },
    });
  },
);

app.put(
  "/make-server-21787a85/progress/:courseId",
  async (c) => {
    const authHeader = c.req.header("Authorization");
    const { error: authError, user } =
      await verifyUser(authHeader);
    if (authError || !user)
      return c.json({ error: "Unauthorized" }, 401);

    const courseId = c.req.param("courseId");
    const updates = await c.req.json();
    const existing = (await kv.get(
      `progress:${user.id}:${courseId}`,
    )) || {
      user_id: user.id,
      course_id: courseId,
      progress_percentage: 0,
      completed_lessons: [],
    };
    const progress = {
      ...existing,
      ...updates,
      last_accessed: new Date().toISOString(),
    };
    await kv.set(`progress:${user.id}:${courseId}`, progress);
    return c.json({ progress });
  },
);

// ==================== ASSESSMENT ====================

app.get(
  "/make-server-21787a85/assessments/:courseId",
  async (c) => {
    const courseId = c.req.param("courseId");
    const questions = await kv.getByPrefix(
      `question:${courseId}:`,
    );
    return c.json({ questions: questions || [] });
  },
);

app.post(
  "/make-server-21787a85/assessments/:courseId/submit",
  async (c) => {
    const authHeader = c.req.header("Authorization");
    const { error: authError, user } =
      await verifyUser(authHeader);
    if (authError || !user)
      return c.json({ error: "Unauthorized" }, 401);

    const courseId = c.req.param("courseId");
    const { answers } = await c.req.json();
    const id = crypto.randomUUID();
    const submission = {
      id,
      user_id: user.id,
      course_id: courseId,
      answers,
      submitted_at: new Date().toISOString(),
    };
    await kv.set(
      `submission:${user.id}:${courseId}:${id}`,
      submission,
    );
    return c.json({ submission, message: "Success" });
  },
);

// ==================== CERTIFICATE ====================

app.get("/make-server-21787a85/certificates", async (c) => {
  const authHeader = c.req.header("Authorization");
  const { error: authError, user } =
    await verifyUser(authHeader);
  if (authError || !user)
    return c.json({ error: "Unauthorized" }, 401);
  const certificates = await kv.getByPrefix(
    `certificate:${user.id}:`,
  );
  return c.json({ certificates: certificates || [] });
});

app.post("/make-server-21787a85/certificates", async (c) => {
  const authHeader = c.req.header("Authorization");
  const { error: authError, user } =
    await verifyUser(authHeader);
  if (authError || !user)
    return c.json({ error: "Unauthorized" }, 401);

  const { course_id } = await c.req.json();
  const id = crypto.randomUUID();
  const cert = {
    id,
    user_id: user.id,
    course_id,
    issued_at: new Date().toISOString(),
    certificate_number: `NORTIS-${Date.now()}`,
  };
  await kv.set(`certificate:${user.id}:${course_id}`, cert);
  return c.json({ certificate: cert });
});

// ==================== TRANSACTIONS ====================

app.get("/make-server-21787a85/transactions", async (c) => {
  const authHeader = c.req.header("Authorization");
  const { error: authError, user } =
    await verifyUser(authHeader);
  if (authError || !user)
    return c.json({ error: "Unauthorized" }, 401);
  const txs = await kv.getByPrefix(`transaction:${user.id}:`);
  return c.json({ transactions: txs || [] });
});

app.post("/make-server-21787a85/transactions", async (c) => {
  const authHeader = c.req.header("Authorization");
  const { error: authError, user } =
    await verifyUser(authHeader);
  if (authError || !user)
    return c.json({ error: "Unauthorized" }, 401);

  const data = await c.req.json();
  const id = crypto.randomUUID();
  const tx = {
    id,
    user_id: user.id,
    ...data,
    created_at: new Date().toISOString(),
  };
  await kv.set(`transaction:${user.id}:${id}`, tx);
  return c.json({ transaction: tx });
});

// ==================== MENTOR FEEDBACK ====================

app.post("/make-server-21787a85/mentor/feedback", async (c) => {
  const authHeader = c.req.header("Authorization");
  const { error: authError, user } =
    await verifyUser(authHeader);
  if (authError || !user)
    return c.json({ error: "Unauthorized" }, 401);
  const data = await c.req.json();
  const id = crypto.randomUUID();
  const feedback = {
    id,
    mentor_id: user.id,
    ...data,
    created_at: new Date().toISOString(),
  };
  await kv.set(`feedback:${data.submission_id}`, feedback);
  return c.json({ feedback });
});

// ==================== AI SESSION ====================

app.post("/make-server-21787a85/ai/sessions", async (c) => {
  const authHeader = c.req.header("Authorization");
  const { error: authError, user } =
    await verifyUser(authHeader);
  if (authError || !user)
    return c.json({ error: "Unauthorized" }, 401);
  const { question, course_id } = await c.req.json();
  const id = crypto.randomUUID();
  const session = {
    id,
    user_id: user.id,
    course_id,
    question,
    response: "AI Response...",
    created_at: new Date().toISOString(),
  };
  await kv.set(`ai-session:${user.id}:${id}`, session);
  return c.json({ session });
});

// ==================== ADMIN ROUTES (SUPABASE ADMIN) ====================

app.get(
  "/make-server-21787a85/admin/courses/:courseId/students",
  async (c) => {
    const authHeader = c.req.header("Authorization");
    const { error: authError, user } =
      await verifyUser(authHeader);
    if (authError || !user)
      return c.json({ error: "Unauthorized" }, 401);

    const courseId = c.req.param("courseId");
    const allEnroll = await kv.getByPrefix("enrollment:");
    const courseEnroll = (allEnroll || []).filter(
      (e: any) => e.course_id === courseId,
    );
    const students = await Promise.all(
      courseEnroll.map(async (e: any) => {
        const student = await kv.get(`user:${e.user_id}`);
        const progress = await kv.get(
          `progress:${e.user_id}:${courseId}`,
        );
        return {
          id: e.id,
          enrolled_at: e.enrolled_at,
          student: student || { name: "N/A" },
          progress: progress || { progress_percentage: 0 },
        };
      }),
    );
    return c.json({ students });
  },
);

app.get(
  "/make-server-21787a85/admin/transactions",
  async (c) => {
    const authHeader = c.req.header("Authorization");
    const { error: authError, user } =
      await verifyUser(authHeader);
    if (authError || !user)
      return c.json({ error: "Unauthorized" }, 401);
    const txs = await kv.getByPrefix("transaction:");
    return c.json({ transactions: txs || [] });
  },
);

app.delete(
  "/make-server-21787a85/admin/users/:userId",
  async (c) => {
    const authHeader = c.req.header("Authorization");
    const { error: authError, user } =
      await verifyUser(authHeader);
    if (authError || !user)
      return c.json({ error: "Unauthorized" }, 401);

    const userId = c.req.param("userId");
    await kv.del(`user:${userId}`);
    // --- PERBAIKAN 3: Gunakan supabaseAdmin untuk fungsi Auth Admin ---
    await supabaseAdmin.auth.admin.deleteUser(userId);
    return c.json({ message: "User deleted" });
  },
);

app.get("/make-server-21787a85/admin/users", async (c) => {
  const authHeader = c.req.header("Authorization");
  const { error: authError, user } =
    await verifyUser(authHeader);
  if (authError || !user)
    return c.json({ error: "Unauthorized" }, 401);
  const users = await kv.getByPrefix("user:");
  return c.json({ users: users || [] });
});

app.get("/make-server-21787a85/mentors", async (c) => {
  const authHeader = c.req.header("Authorization");
  const { error: authError, user } =
    await verifyUser(authHeader);
  if (authError || !user)
    return c.json({ error: "Unauthorized" }, 401);

  const { data, error } = await supabase
    .from("users")
    .select("user_id, name, email")
    .eq("role_id", 2);
  if (error) {
    const all = await kv.getByPrefix("user:");
    return c.json({
      mentors: (all || []).filter(
        (u: any) => u.role === "mentor",
      ),
    });
  }
  return c.json({ mentors: data || [] });
});

app.get("/make-server-21787a85/admin/stats", async (c) => {
  const authHeader = c.req.header("Authorization");
  const { error: authError, user } =
    await verifyUser(authHeader);
  if (authError || !user)
    return c.json({ error: "Unauthorized" }, 401);

  const { count: courseCount } = await supabase
    .from("courses")
    .select("*", { count: "exact", head: true });
  const users = await kv.getByPrefix("user:");
  const transactions = await kv.getByPrefix("transaction:");

  return c.json({
    stats: {
      total_users: (users || []).length,
      total_courses: courseCount || 0,
      total_transactions: (transactions || []).length,
      free_memberships: (users || []).filter(
        (u: any) => u.membership_status === "free",
      ).length,
      premium_memberships: (users || []).filter(
        (u: any) => u.membership_status === "premium",
      ).length,
      total_revenue: (transactions || []).reduce(
        (sum: number, t: any) => sum + (t.amount || 0),
        0,
      ),
    },
  });
});

// ==================== MEMBERSHIPS ====================

app.post("/make-server-21787a85/memberships", async (c) => {
  const authHeader = c.req.header("Authorization");
  const { error: authError, user } =
    await verifyUser(authHeader);
  if (authError || !user)
    return c.json({ error: "Unauthorized" }, 401);

  const { type, months, amount } = await c.req.json();
  const id = crypto.randomUUID();
  const endDate = new Date();
  endDate.setMonth(endDate.getMonth() + months);

  const membership = {
    id,
    user_id: user.id,
    type,
    months,
    end_date: endDate.toISOString(),
    status: "active",
  };
  await kv.set(`membership:${user.id}:${id}`, membership);

  const userData = await kv.get(`user:${user.id}`);
  if (userData) {
    await kv.set(`user:${user.id}`, {
      ...userData,
      membership_status: "premium",
    });
    // --- PERBAIKAN 4: Update Metadata pakai supabaseAdmin ---
    await supabaseAdmin.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...user.user_metadata,
        membership_status: "premium",
      },
    });
  }
  return c.json({ membership });
});

app.get("/make-server-21787a85/subscription-plans", (c) => {
  return c.json({
    plans: [
      {
        id: "12-months",
        name: "1 Year Premium",
        price: 149.99,
      },
    ],
  });
});

// ==================== PUBLIC VIDEOS MANAGEMENT ====================

// GET: Ambil semua video
app.get(
  "/make-server-21787a85/admin/public-videos",
  async (c) => {
    try {
      const { data, error } = await supabaseAdmin
        .from("public_videos")
        .select("*, categories(cat_name)")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return c.json({ data });
    } catch (error: any) {
      return c.json({ error: error.message }, 500);
    }
  },
);

// POST: Tambah video
app.post(
  "/make-server-21787a85/admin/public-videos",
  async (c) => {
    try {
      const authHeader = c.req.header("Authorization");
      const { error: authError, user } =
        await verifyUser(authHeader);
      if (authError || !user)
        return c.json({ error: "Unauthorized" }, 401);

      const body = await c.req.json();
      const { data, error } = await supabaseAdmin
        .from("public_videos")
        .insert([{ ...body, created_by: user.id }])
        .select()
        .single();

      if (error) throw error;
      return c.json({ data });
    } catch (error: any) {
      return c.json({ error: error.message }, 500);
    }
  },
);

// DELETE: Hapus video
app.delete(
  "/make-server-21787a85/admin/public-videos/:id",
  async (c) => {
    try {
      const id = c.req.param("id");
      const { error } = await supabaseAdmin
        .from("public_videos")
        .delete()
        .eq("video_id", id);

      if (error) throw error;
      return c.json({ message: "Deleted" });
    } catch (error: any) {
      return c.json({ error: error.message }, 500);
    }
  },
);

// ==================== LEARNING PLAYER ====================

app.get(
  "/make-server-21787a85/admin/lessons/:id",
  async (c) => {
    const { data, error } = await supabase
      .from("lessons")
      .select("*")
      .eq("lesson_id", c.req.param("id"))
      .single();
    return error
      ? c.json({ error: error.message }, 404)
      : c.json({ data });
  },
);

app.get(
  "/make-server-21787a85/admin/assessments/:id/details",
  async (c) => {
    const { data, error } = await supabase
      .from("assessments")
      .select(`*, questions (*)`)
      .eq("assessment_id", c.req.param("id"))
      .single();
    return error
      ? c.json({ error: error.message }, 404)
      : c.json({ data });
  },
);

// ==================== MIDTRANS PAYMENT ====================

app.post(
  "/make-server-21787a85/payment/midtrans/create-token",
  async (c) => {
    try {
      // 1. Ambil sessionId dari BODY (karena pakai publicApiCall)
      const { courseId, amount, courseName, sessionId } =
        await c.req.json();

      if (!sessionId) {
        return c.json({ error: "Sesi tidak ditemukan" }, 401);
      }

      // 2. Verifikasi user secara manual menggunakan sessionId mentah dari Body
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser(sessionId);

      if (authError || !user) {
        console.log(
          "Midtrans: Unauthorized user via sessionId",
        );
        return c.json(
          { error: "Sesi tidak valid, silakan login ulang" },
          401,
        );
      }

      if (!courseId || !amount) {
        return c.json(
          {
            error: "Missing required fields: courseId, amount",
          },
          400,
        );
      }

      console.log(
        "🔐 Creating Midtrans transaction for user:",
        user.id,
      );

      // 3. Generate unique order ID
      const orderId = `NORTIS-${Date.now()}-${Math.random().toString(36).substring(7).toUpperCase()}`;

      // 4. Persiapan Midtrans API
      const midtransServerKey = Deno.env.get(
        "MIDTRANS_SERVER_KEY",
      );
      if (!midtransServerKey) {
        return c.json(
          { error: "Payment gateway not configured" },
          500,
        );
      }

      const authString = btoa(`${midtransServerKey}:`);

      const snapPayload = {
        transaction_details: {
          order_id: orderId,
          gross_amount: amount,
        },
        customer_details: {
          first_name:
            user.user_metadata?.name ||
            user.email.split("@")[0],
          email: user.email,
        },
        item_details: [
          {
            id: `course-${courseId}`,
            price: amount,
            quantity: 1,
            name: courseName || `Course ${courseId}`,
          },
        ],
      };

      // 5. Panggil Midtrans Snap API
      const midtransResponse = await fetch(
        "https://app.sandbox.midtrans.com/snap/v1/transactions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Basic ${authString}`,
          },
          body: JSON.stringify(snapPayload),
        },
      );

      const midtransData = await midtransResponse.json();

      if (!midtransResponse.ok) {
        return c.json(
          {
            error: "Failed to create payment token",
            details: midtransData,
          },
          500,
        );
      }

      // 6. SIMPAN KE DATABASE (Tabel transactions)
      // Sesuai skemamu: ada kolom snap_token dan order_id
      const { error: transError } = await supabase
        .from("transactions")
        .insert([
          {
            user_id: user.id,
            course_id: courseId,
            amount: amount,
            status: "pending",
            order_id: orderId,
            snap_token: midtransData.token, // Simpan token di sini
          },
        ]);

      if (transError) {
        console.error(
          "Error saving transaction to DB:",
          transError.message,
        );
      }

      return c.json({
        token: midtransData.token,
        order_id: orderId,
      });
    } catch (error: any) {
      console.error("Midtrans create token error:", error);
      return c.json({ error: error.message }, 500);
    }
  },
);

// ==================== WEBHOOK HANDLER ====================

app.post(
  "/make-server-21787a85/payment/midtrans/notification",
  async (c) => {
    try {
      const notification = await c.req.json();
      const { order_id, transaction_status, fraud_status } =
        notification;

      let paymentStatus = "pending";
      if (
        transaction_status === "settlement" ||
        (transaction_status === "capture" &&
          fraud_status === "accept")
      ) {
        paymentStatus = "settlement";
      } else if (
        ["cancel", "deny", "expire"].includes(
          transaction_status,
        )
      ) {
        paymentStatus = "failed";
      }

      console.log(
        `💳 Updating DB for ${order_id}: ${paymentStatus}`,
      );

      // Update status di tabel transactions
      const { data: transaction, error: fetchError } =
        await supabase
          .from("transactions")
          .update({ status: paymentStatus })
          .eq("order_id", order_id)
          .select()
          .single();

      if (fetchError || !transaction) {
        return c.json({ error: "Transaction not found" }, 404);
      }

      // Jika sukses, beri akses kursus di tabel user_course_progress
      if (paymentStatus === "settlement") {
        const { error: enrollError } = await supabase
          .from("user_course_progress")
          .insert([
            {
              user_id: transaction.user_id,
              course_id: transaction.course_id,
              is_completed: false,
            },
          ]);

        if (
          enrollError &&
          !enrollError.message.includes("unique")
        ) {
          console.error(
            "Enrollment failed:",
            enrollError.message,
          );
        }
      }

      return c.json({ status: "ok" });
    } catch (error: any) {
      return c.json({ error: error.message }, 500);
    }
  },
);

// ==================== CHECK STATUS (GET) ====================

app.get(
  "/make-server-21787a85/payment/status/:orderId",
  async (c) => {
    try {
      // Ambil sessionId dari QUERY PARAM karena ini GET request
      const sessionId = c.req.query("sessionId");
      const orderId = c.req.param("orderId");

      if (!sessionId)
        return c.json({ error: "Unauthorized" }, 401);

      const {
        data: { user },
      } = await supabase.auth.getUser(sessionId);
      if (!user) return c.json({ error: "Unauthorized" }, 401);

      const { data: transaction, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("order_id", orderId)
        .eq("user_id", user.id)
        .single();

      if (error || !transaction)
        return c.json({ error: "Not found" }, 404);

      return c.json({ transaction });
    } catch (error: any) {
      return c.json({ error: error.message }, 500);
    }
  },
);

Deno.serve(app.fetch);