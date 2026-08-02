import {
  Plus,
  Search,
  FolderOpen,
  Edit,
  Trash2,
} from "lucide-react";
import { Button } from "../../components/Button";
import { motion, AnimatePresence } from "motion/react";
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
import { useCategories } from "../../hooks/useCategories";
import { CategoryModal } from "../../components/categorymanagement/CategoryModal";

import { Alert } from "../../components/ui/Alert";

export default function CategoriesManagement() {
  const {
    loading,
    showModal,
    setShowModal,
    editingCategory,
    setEditingCategory,
    formData,
    setFormData,
    searchTerm,
    setSearchTerm,
    success,
    setSuccess,
    error,
    setError,
    handleSubmit,
    handleDelete,
    handleEdit,
    filteredCategories,
    categories,
  } = useCategories();

  if (loading && categories.length === 0) {
    return (
      <LoadingSpinner fullScreen text="loading categories..." />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8 italic">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="Categories Management"
          description="Manage course categories and metadata"
          icon={FolderOpen}
          action={
            <Button
              onClick={() => {
                setEditingCategory(null);
                setFormData({ name: "", description: "" });
                setShowModal(true);
              }}
              variant="primary"
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add category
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total Categories"
            value={categories.length}
            icon={FolderOpen}
            color="primary"
          />
          <StatCard
            title="Filtered Results"
            value={filteredCategories.length}
            icon={Search}
            color="secondary"
          />
        </div>

        <Card>
          <Input
            icon={Search}
            type="text"
            placeholder="search categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </Card>

        <Card>
          {filteredCategories.length === 0 ? (
            <div className="text-center py-12">
              <FolderOpen className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-xl font-semibold mb-2">
                no categories found
              </h3>
              <p className="text-muted-foreground">
                {searchTerm
                  ? "try adjusting your search"
                  : "get started by adding your first category"}
              </p>
            </div>
          ) : (
            <Table
              headers={[
                "Category Name",
                "Description",
                "Created At",
                "Actions",
              ]}
            >
              {filteredCategories.map((cat) => (
                <TableRow key={cat.cat_id}>
                  <TableCell>
                    <div>
                      <p className="font-semibold text-foreground">
                        {cat.cat_name}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">
                        id: #{cat.cat_id}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {cat.description || "-"}
                    </p>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground">
                      {new Date(cat.created_at)
                        .toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                        .toLowerCase()}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(cat)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(cat.cat_id)}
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

        <AnimatePresence>
          <CategoryModal
            showModal={showModal}
            setShowModal={setShowModal}
            editingCategory={editingCategory}
            formData={formData}
            setFormData={setFormData}
            handleSubmit={handleSubmit}
            loading={loading}
          />
        </AnimatePresence>
      </div>
    </div>
  );
}