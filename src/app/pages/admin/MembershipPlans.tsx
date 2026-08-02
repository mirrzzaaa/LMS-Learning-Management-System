import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../components/Button";
import {
  Plus,
  Edit,
  Trash2,
  X,
  Crown,
  ListPlus,
  Percent,
  Check,
} from "lucide-react";
import { supabase } from "/src/utils/supabase-client";
import { motion, AnimatePresence } from "motion/react";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import { Card } from "../../components/ui/Card";
import {
  Table,
  TableRow,
  TableCell,
} from "../../components/ui/Table";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";

interface MembershipPlan {
  plan_id: number;
  name: string;
  price: number;
  duration_months: number;
  discount_pct: number;
  is_recommended: boolean;
  features: string[];
  status: string;
  created_at: string;
}

export default function MembershipPlans() {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] =
    useState<MembershipPlan | null>(null);

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    price: 0,
    duration_months: 1,
    discount_pct: 0,
    is_recommended: false,
    features: "",
    status: "active",
  });

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");

    if (sessionId) {
      fetchPlans();
    } else {
      navigate("/login");
    }
  }, []);

  async function fetchPlans() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("membership_plans")
        .select("*")
        .order("duration_months", { ascending: true });

      if (error) throw error;
      setPlans(data || []);
    } catch (err: any) {
      setError("Failed to load plans: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setLoading(true);
      setError("");

      const payload = {
        name: formData.name,
        price: Number(formData.price),
        duration_months: Number(formData.duration_months),
        discount_pct: Number(formData.discount_pct),
        is_recommended: formData.is_recommended,
        features: formData.features
          .split(",")
          .map((f) => f.trim())
          .filter((f) => f !== ""),
        status: formData.status,
      };

      if (editingPlan) {
        const { error } = await supabase
          .from("membership_plans")
          .update(payload)
          .eq("plan_id", editingPlan.plan_id);
        if (error) throw error;
        setSuccess("Plan updated successfully!");
      } else {
        const { error } = await supabase
          .from("membership_plans")
          .insert([payload]);
        if (error) throw error;
        setSuccess("Plan created successfully!");
      }

      setShowModal(false);
      setEditingPlan(null);
      fetchPlans();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      setError("Failed to save: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    if (
      !confirm(
        "Delete this plan? Users currently subscribed might be affected.",
      )
    )
      return;
    try {
      const { error } = await supabase
        .from("membership_plans")
        .delete()
        .eq("plan_id", id);
      if (error) throw error;
      setSuccess("Plan deleted successfully!");
      fetchPlans();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      setError("Delete failed: " + err.message);
    }
  }

  function handleEdit(plan: MembershipPlan) {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      price: plan.price,
      duration_months: plan.duration_months,
      discount_pct: plan.discount_pct,
      is_recommended: plan.is_recommended,
      features: plan.features.join(", "),
      status: plan.status,
    });
    setShowModal(true);
  }

  if (loading && plans.length === 0)
    return (
      <LoadingSpinner fullScreen text="Syncing Plans..." />
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8 italic text-left">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="Membership Management"
          description="Configure premium subscription tiers and pricing"
          icon={Crown}
          action={
            <Button
              onClick={() => {
                setEditingPlan(null);
                setFormData({
                  name: "",
                  price: 0,
                  duration_months: 1,
                  discount_pct: 0,
                  is_recommended: false,
                  features: "",
                  status: "active",
                });
                setShowModal(true);
              }}
              variant="primary"
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add New Plan
            </Button>
          }
        />

        {/* Container Wrapper untuk Pop-up */}
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[9999] w-full max-w-md px-4 pointer-events-none">
          <AnimatePresence mode="wait">
            {success && (
              <motion.div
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

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Active Tiers"
            value={
              plans.filter((p) => p.status === "active").length
            }
            icon={Check}
            color="primary"
          />
          <StatCard
            title="Total Plans"
            value={plans.length}
            icon={ListPlus}
            color="secondary"
          />
          <StatCard
            title="Average Discount"
            value={`${Math.round(plans.reduce((acc, curr) => acc + curr.discount_pct, 0) / (plans.length || 1))}%`}
            icon={Percent}
            color="warning"
          />
        </div>

        {/* Plans Table */}
        <Card>
          <div className="overflow-x-auto">
            <Table
              headers={[
                "Plan Name",
                "Pricing (Rp)",
                "Duration",
                "Status",
                "Actions",
              ]}
            >
              {plans.map((plan) => (
                <TableRow key={plan.plan_id}>
                  <TableCell>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold tracking-tighter text-foreground">
                          {plan.name}
                        </p>
                        {plan.is_recommended && (
                          <Badge
                            variant="success"
                            className="text-[8px] h-4"
                          >
                            Recomended
                          </Badge>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground line-clamp-1">
                        {plan.features.slice(0, 3).join(" • ")}
                        {plan.features.length > 3 &&
                          ` +${plan.features.length - 3} more`}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-mono text-sm">
                      <p className="text-slate-400 line-through text-[10px]">
                        Rp {plan.price.toLocaleString()}
                      </p>
                      <p className="text-primary font-bold">
                        Rp{" "}
                        {(
                          plan.price -
                          (plan.price * plan.discount_pct) / 100
                        ).toLocaleString()}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="font-bold"
                    >
                      {plan.duration_months} Month(s)
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        plan.status === "active"
                          ? "success"
                          : "warning"
                      }
                    >
                      {plan.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(plan)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          handleDelete(plan.plan_id)
                        }
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </Table>
          </div>
        </Card>

        {/* Add/Edit Modal */}
        <AnimatePresence>
          {showModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              onClick={() => setShowModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-card border-2 border-border rounded-3xl max-w-2xl w-full p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto custom-scrollbar"
              >
                <button
                  onClick={() => setShowModal(false)}
                  className="absolute top-6 right-6 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-6 h-6" />
                </button>

                <h2 className="text-3xl font-semibold mb-8 tracking-tighter text-primary">
                  {editingPlan
                    ? "Modify Plan"
                    : "New Membership"}
                </h2>

                <form
                  onSubmit={handleSubmit}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-semibold tracking-widest text-muted-foreground mb-2">
                      Plan Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          name: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:border-primary outline-none transition-all"
                      placeholder="e.g. 3 Month Premium"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-widest text-muted-foreground mb-2">
                      Base Price (Rp)
                    </label>
                    <input
                      type="number"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          price: Number(e.target.value),
                        })
                      }
                      className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:border-primary outline-none transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-widest text-muted-foreground mb-2">
                      Discount (%)
                    </label>
                    <input
                      type="number"
                      value={formData.discount_pct}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          discount_pct: Number(e.target.value),
                        })
                      }
                      className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:border-primary outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-widest text-muted-foreground mb-2">
                      Duration (Months)
                    </label>
                    <input
                      type="number"
                      value={formData.duration_months}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          duration_months: Number(
                            e.target.value,
                          ),
                        })
                      }
                      placeholder="e.g. 9999"
                      className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:border-primary outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold tracking-widest text-muted-foreground mb-2">
                      Tier Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          status: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl focus:border-primary outline-none transition-all"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Disabled</option>
                    </select>
                  </div>

                  {/* Plan Benefits List */}
                  <div className="md:col-span-2 space-y-3">
                    <label className="block text-[10px] font-semibold tracking-widest text-muted-foreground">
                      Plan Benefits (Point by Point)
                    </label>
                    <div className="space-y-2">
                      {formData.features
                        .split(",")
                        .map((feat, index) => {
                          const exampleBenefits = [
                            "Access to all premium courses",
                            "Unlimited AI learning assistant",
                            "Priority mentor support & chat",
                            "Official digital certificates",
                            "Exclusive monthly webinars",
                            "No ads learning experience",
                          ];
                          return (
                            <div
                              key={index}
                              className="flex items-center gap-2 group"
                            >
                              <div className="shrink-0 flex items-center justify-center w-6">
                                <Check
                                  size={18}
                                  strokeWidth={3}
                                  className="text-primary"
                                />
                              </div>
                              <input
                                type="text"
                                value={feat}
                                placeholder={`e.g. ${exampleBenefits[index % exampleBenefits.length]}`}
                                onChange={(e) => {
                                  const newFeats =
                                    formData.features.split(
                                      ",",
                                    );
                                  newFeats[index] =
                                    e.target.value;
                                  setFormData({
                                    ...formData,
                                    features:
                                      newFeats.join(","),
                                  });
                                }}
                                className="flex-1 bg-transparent border-b border-border py-1 focus:border-primary outline-none text-sm transition-all"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const newFeats =
                                    formData.features
                                      .split(",")
                                      .filter(
                                        (_, i) => i !== index,
                                      );
                                  setFormData({
                                    ...formData,
                                    features:
                                      newFeats.join(","),
                                  });
                                }}
                                className="opacity-0 group-hover:opacity-100 p-1 text-destructive hover:bg-destructive/10 rounded transition-all"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          );
                        })}
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          features:
                            formData.features +
                            (formData.features ? "," : "") +
                            " ",
                        })
                      }
                      className="mt-4 w-full bg-primary/5 border border-primary/20 hover:bg-primary/10 transition-all duration-300 py-6 rounded-2xl flex items-center justify-center gap-3 group"
                    >
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center transition-colors">
                        <Plus
                          size={16}
                          strokeWidth={3}
                          className="text-primary"
                        />
                      </div>
                      <span className="text-[11px] font-semibold tracking-[0.2em] italic text-primary">
                        Add New Benefit Point
                      </span>
                    </Button>
                  </div>

                  <div className="md:col-span-2 flex items-center gap-3 bg-muted/20 p-4 rounded-2xl border-2 border-border">
                    <input
                      type="checkbox"
                      checked={formData.is_recommended}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          is_recommended: e.target.checked,
                        })
                      }
                      className="w-5 h-5 accent-primary cursor-pointer"
                    />
                    <label className="text-sm font-semibold tracking-tight cursor-pointer">
                      Set as Recommended Plan
                    </label>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    className="md:col-span-2 w-full py-4  font-semibold tracking-widest"
                    disabled={loading}
                  >
                    {loading
                      ? "Processing..."
                      : editingPlan
                        ? "Update Plan"
                        : "Create Plan"}
                  </Button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}