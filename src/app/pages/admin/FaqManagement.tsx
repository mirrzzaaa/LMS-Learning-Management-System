import { useState, useEffect } from "react";
import {
  Plus,
  Edit,
  Trash2,
  HelpCircle,
  Search,
} from "lucide-react";
import { useFaqs } from "../../hooks/useFaqs";
import { AddFaqModal } from "../../components/faq/AddFaqModal";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import { Card } from "../../components/ui/Card";
import {
  Table,
  TableRow,
  TableCell,
} from "../../components/ui/Table";
import { Input } from "../../components/ui/Input";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { motion, AnimatePresence } from "motion/react";
import { Badge } from "../../components/ui/Badge";

export default function FaqManagement() {
  const { getFaqs, deleteFaq, loading } = useFaqs();
  const [faqs, setFaqs] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFaq, setSelectedFaq] = useState<any>(null);

  // State untuk feedback user (konsisten dengan categories)
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const refreshData = async () => {
    try {
      const data = await getFaqs();
      setFaqs(data);
    } catch (err: any) {
      setError("failed to load faqs");
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleDelete = async (id: number) => {
    if (confirm("are you sure you want to delete this faq?")) {
      try {
        await deleteFaq(id);
        setSuccess("faq deleted successfully");
        refreshData();
      } catch (err: any) {
        setError(err.message);
      }
    }
  };

  const filteredFaqs = faqs.filter((faq) =>
    faq.question
      .toLowerCase()
      .includes(searchTerm.toLowerCase()),
  );

  if (loading && faqs.length === 0) {
    return <LoadingSpinner fullScreen text="loading faqs..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8 italic">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="FAQ Management"
          description="Manage frequently asked questions for students"
          icon={HelpCircle}
          action={
            <Button
              onClick={() => {
                setSelectedFaq(null);
                setIsModalOpen(true);
              }}
              variant="primary"
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add FAQ
            </Button>
          }
        />

        {/* Floating Notifications */}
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

        {/* Stats Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total FAQs"
            value={faqs.length}
            icon={HelpCircle}
            color="primary"
          />
          <StatCard
            title="Active Content"
            value={faqs.filter((f) => f.is_active).length}
            icon={Search}
            color="secondary"
          />
        </div>

        {/* Search Card */}
        <Card>
          <Input
            icon={Search}
            type="text"
            placeholder="search by question..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </Card>

        {/* Table Section */}
        <Card>
          {filteredFaqs.length === 0 ? (
            <div className="text-center py-12">
              <HelpCircle className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-xl font-semibold mb-2">
                no faqs found
              </h3>
              <p className="text-muted-foreground">
                {searchTerm
                  ? "try adjusting your search"
                  : "start by adding your first faq"}
              </p>
            </div>
          ) : (
            <Table
              headers={[
                "Order",
                "Faq Details",
                "Status",
                "Actions",
              ]}
            >
              {filteredFaqs.map((faq) => (
                <TableRow key={faq.faq_id}>
                  <TableCell>
                    <span className="font-mono text-slate-400">
                      #{faq.order_index}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-md">
                      <p className="font-semibold text-foreground">
                        {faq.question}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-1">
                        {faq.answer}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        faq.is_active ? "success" : "warning"
                      }
                    >
                      {faq.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedFaq(faq);
                          setIsModalOpen(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(faq.faq_id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </Table>
          )}
        </Card>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <AddFaqModal
            onClose={() => setIsModalOpen(false)}
            onSuccess={() => {
              setSuccess(
                selectedFaq ? "faq updated" : "faq added",
              );
              refreshData();
            }}
            editData={selectedFaq}
          />
        )}
      </AnimatePresence>
    </div>
  );
}