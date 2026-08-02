import { useState, useEffect } from "react";
import { Button } from "../../components/Button";
import {
  Users,
  Edit,
  Trash2,
  X,
  UserPlus,
  Briefcase,
  User,
  ShieldCheck,
  Key,
  Mail,
} from "lucide-react";
import { supabase } from "/src/utils/supabase-client";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import {
  Table,
  TableRow,
  TableCell,
} from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { Card } from "../../components/ui/Card";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { motion, AnimatePresence } from "motion/react";
import { createClient } from "@supabase/supabase-js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateTempPassword(length = 12): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const special = "@#$!";
  const all = upper + lower + digits + special;

  // Guarantee at least one char from each group
  const pick = (src: string) =>
    src[Math.floor(Math.random() * src.length)];

  const required = [
    pick(upper),
    pick(lower),
    pick(digits),
    pick(special),
  ];

  const rest = Array.from(
    { length: length - required.length },
    () => pick(all),
  );

  return [...required, ...rest]
    .sort(() => Math.random() - 0.5)
    .join("");
}

const ROLE_ID_MAP: Record<string, number> = {
  admin: 1,
  mentor: 2,
  student: 3,
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function UserManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    role: "student",
  });

  // ── Auto-dismiss success after 4 s ────────────────────────────────────────
  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(""), 4000);
    return () => clearTimeout(t);
  }, [success]);

  // ── Load on mount ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (localStorage.getItem("session_id")) {
      loadUsers();
    } else {
      setLoading(false);
    }
  }, []);

  // ── Data helpers ──────────────────────────────────────────────────────────

  async function loadUsers() {
    try {
      setLoading(true);
      const { data, error: err } = await supabase
        .from("users")
        .select(`*, roles (role_name)`)
        .order("created_at", { ascending: false });

      if (err) throw err;

      setUsers(
        data.map((u) => ({
          id: u.user_id,
          name: u.name,
          email: u.email,
          role: u.roles?.role_name?.toLowerCase() ?? "student",
          membership_status:
            u.membership_status?.toLowerCase() ?? "none",
          created_at: u.created_at,
        })),
      );
    } catch (e: any) {
      setError("Failed to load users");
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  // ── Create + invite ───────────────────────────────────────────────────────

  async function handleCreateUser() {
    if (!newUser.name.trim() || !newUser.email.trim()) {
      setError("Name and email are required.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const tempPassword = generateTempPassword();

      // Use a ghost client so admin's session is NOT affected by signUp
      // @ts-ignore – internal fields
      const ghostClient = createClient(
        supabase.supabaseUrl,
        supabase.supabaseKey,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        },
      );

      // 1. Create auth user
      const { data, error: authError } =
        await ghostClient.auth.signUp({
          email: newUser.email,
          password: tempPassword,
          options: {
            data: { name: newUser.name, role: newUser.role },
          },
        });
      if (authError) throw authError;

      if (data.user) {
        // 2. Insert into public.users if the DB trigger hasn't done it yet
        const { data: existing } = await supabase
          .from("users")
          .select("user_id")
          .eq("user_id", data.user.id)
          .single();

        if (!existing) {
          const { error: dbError } = await supabase
            .from("users")
            .insert([
              {
                user_id: data.user.id,
                name: newUser.name,
                email: newUser.email,
                role_id: ROLE_ID_MAP[newUser.role] ?? 3,
                membership_status: "Free",
              },
            ]);

          if (dbError) {
            if (dbError.code === "23505")
              throw new Error("Email already registered!");
            throw dbError;
          }
        }

        // 3. Send invitation email via Edge Function
        const { error: fnError } =
          await supabase.functions.invoke("send-invitation", {
            body: {
              email: newUser.email,
              name: newUser.name,
              role: newUser.role,
              tempPassword,
              loginUrl: `${window.location.origin}/login`,
            },
          });

        if (fnError) {
          // Non-fatal: user was created; just warn about email
          console.warn("Invitation email failed:", fnError);
          setSuccess(
            `User created, but invitation email failed to send. Check Edge Function logs.`,
          );
        } else {
          setSuccess(`Invitation sent to ${newUser.email}`);
        }
      }

      await ghostClient.auth.signOut();

      setIsAddingUser(false);
      setNewUser({ name: "", email: "", role: "student" });
      loadUsers();
    } catch (e: any) {
      const msg =
        e.message?.includes("already registered") ||
        e.code === "23505"
          ? "Email already registered!"
          : (e.message ?? "Failed to create user");
      setError(msg);
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  // ── Update ────────────────────────────────────────────────────────────────

  async function handleUpdateUser() {
    if (!editingUser) return;
    try {
      setLoading(true);
      const { error: err } = await supabase
        .from("users")
        .update({
          role_id: ROLE_ID_MAP[editingUser.role] ?? 3,
          membership_status:
            editingUser.membership_status !== "none"
              ? editingUser.membership_status
                  .charAt(0)
                  .toUpperCase() +
                editingUser.membership_status.slice(1)
              : "Free",
        })
        .eq("user_id", editingUser.id);

      if (err) throw err;

      setSuccess("User updated successfully!");
      setEditingUser(null);
      loadUsers();
    } catch (e: any) {
      setError(e.message ?? "Failed to update user");
    } finally {
      setLoading(false);
    }
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  async function handleDeleteUser(id: string) {
    if (!confirm("Are you sure you want to delete this user?"))
      return;
    try {
      const { error: err } = await supabase
        .from("users")
        .delete()
        .eq("user_id", id);
      if (err) throw err;
      setSuccess("User deleted successfully!");
      loadUsers();
    } catch (e: any) {
      setError(e.message ?? "Failed to delete user");
    }
  }

  // ── Stats ─────────────────────────────────────────────────────────────────

  const roleStats = {
    admin: users.filter((u) => u.role === "admin").length,
    mentor: users.filter((u) => u.role === "mentor").length,
    student: users.filter((u) => u.role === "student").length,
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading && users.length === 0) {
    return (
      <LoadingSpinner fullScreen text="Loading users..." />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* ── Header ── */}
        <PageHeader
          title="User Management"
          description="Manage user accounts and permissions"
          icon={Users}
          action={
            <Button
              onClick={() => setIsAddingUser(true)}
              variant="primary"
              className="flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" /> Add New User
            </Button>
          }
        />

        {/* ── Toast notifications ── */}
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[9999] w-full max-w-md px-4 pointer-events-none">
          <AnimatePresence mode="wait">
            {success && (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="pointer-events-auto"
              >
                <Alert
                  variant="success"
                  onClose={() => setSuccess("")}
                  className="shadow-2xl border-2 border-emerald-500/20"
                >
                  {success}
                </Alert>
              </motion.div>
            )}
            {error && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="pointer-events-auto"
              >
                <Alert
                  variant="error"
                  onClose={() => setError("")}
                  className="shadow-2xl border-2 border-red-500/20"
                >
                  {error}
                </Alert>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Stat cards ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total Students"
            value={roleStats.student}
            icon={User}
            color="primary"
          />
          <StatCard
            title="Total Mentors"
            value={roleStats.mentor}
            icon={Briefcase}
            color="secondary"
          />
          <StatCard
            title="Total Admins"
            value={roleStats.admin}
            icon={ShieldCheck}
            color="warning"
          />
        </div>

        {/* ── Users table ── */}
        <Card>
          <Table
            headers={["Name", "Role", "Membership", "Actions"]}
          >
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <div>
                    <p className="font-medium text-foreground">
                      {user.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      user.role === "admin"
                        ? "warning"
                        : user.role === "mentor"
                          ? "secondary"
                          : "primary"
                    }
                  >
                    {user.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  {user.membership_status &&
                  user.membership_status !== "none" ? (
                    <Badge variant="success">
                      {user.membership_status}
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground">
                      -
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    {/* <Button
  variant="ghost"
  size="sm"
  onClick={() => setEditingUser(user)}
>
  <Edit className="w-4 h-4" />
</Button> 
*/}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteUser(user.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </Table>
        </Card>

        {/* ════════════════════════════════════════
            ADD USER MODAL
        ════════════════════════════════════════ */}
        <AnimatePresence>
          {isAddingUser && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              onClick={() => setIsAddingUser(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-card border-2 border-border rounded-2xl max-w-md w-full p-8 shadow-2xl relative"
              >
                {/* Close */}
                <button
                  onClick={() => setIsAddingUser(false)}
                  className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                <h2 className="text-2xl font-bold mb-1 text-primary">
                  Invite New User
                </h2>
                <p className="text-sm text-muted-foreground mb-6">
                  A temporary password will be auto-generated
                  and emailed to the user.
                </p>

                <div className="space-y-4">
                  <Input
                    label="Full Name"
                    type="text"
                    placeholder="Enter full name"
                    value={newUser.name}
                    onChange={(e) =>
                      setNewUser({
                        ...newUser,
                        name: e.target.value,
                      })
                    }
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    placeholder="Enter email address"
                    value={newUser.email}
                    onChange={(e) =>
                      setNewUser({
                        ...newUser,
                        email: e.target.value,
                      })
                    }
                  />

                  {/* Role select */}
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Role
                    </label>
                    <select
                      className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
                      value={newUser.role}
                      onChange={(e) =>
                        setNewUser({
                          ...newUser,
                          role: e.target.value,
                        })
                      }
                    >
                      <option value="student">Student</option>
                      <option value="mentor">Mentor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  {/* Info strip */}
                  <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 flex items-start gap-3">
                    <Mail className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-primary mb-0.5">
                        Invitation email will be sent
                      </p>
                      <p className="text-[11px] text-primary/70 leading-relaxed">
                        The email will contain their login
                        credentials (email, role &amp; temporary
                        password) plus a direct login button.
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="primary"
                    className="w-full mt-2 flex items-center justify-center gap-2"
                    onClick={handleCreateUser}
                    disabled={loading}
                  >
                    {loading ? (
                      "Sending invitation…"
                    ) : (
                      <>
                        <Key className="w-4 h-4" />
                        Create Account &amp; Send Invite
                      </>
                    )}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ════════════════════════════════════════
            EDIT USER MODAL
        ════════════════════════════════════════ */}
        {/*       <AnimatePresence>
          {editingUser && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              onClick={() => setEditingUser(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-card border-2 border-border rounded-2xl max-w-md w-full p-8 shadow-2xl relative"
              >
                <button
                  onClick={() => setEditingUser(null)}
                  className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                <h2 className="text-2xl font-bold mb-6 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  Edit User
                </h2>

                <div className="mb-6 p-4 bg-muted/30 rounded-xl">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                    Name
                  </p>
                  <p className="font-semibold">
                    {editingUser.name}
                  </p>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mt-3 mb-1">
                    Email
                  </p>
                  <p className="font-semibold">
                    {editingUser.email}
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Role
                    </label>
                    <select
                      className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
                      value={editingUser.role}
                      onChange={(e) =>
                        setEditingUser({
                          ...editingUser,
                          role: e.target.value,
                        })
                      }
                    >
                      <option value="student">Student</option>
                      <option value="mentor">Mentor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Membership Status
                    </label>
                    <select
                      className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all"
                      value={editingUser.membership_status}
                      onChange={(e) =>
                        setEditingUser({
                          ...editingUser,
                          membership_status: e.target.value,
                        })
                      }
                    >
                      <option value="none">None</option>
                      <option value="free">Free</option>
                      <option value="premium">Premium</option>
                    </select>
                  </div>

                  <div className="flex gap-3 mt-6">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setEditingUser(null)}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      className="flex-1"
                      onClick={handleUpdateUser}
                      disabled={loading}
                    >
                      {loading ? "Saving…" : "Save Changes"}
                    </Button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>*/}
      </div>
    </div>
  );
}