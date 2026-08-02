import { useState } from "react";
import { useNavigate, useLocation } from "react-router";
import {
  Plus,
  Edit,
  Trash2,
  PlayCircle,
  FileText,
  Target,
} from "lucide-react";
import { Button } from "../Button";
import { CourseContentModal } from "../CourseContentModal";
import { publicApiCall } from "/src/utils/supabase-client";

export function ContentManager({
  structure,
  courseId,
  onRefresh,
}: any) {
  const navigate = useNavigate();
  const location = useLocation();

  const [modalConfig, setModalConfig] = useState<any>({
    show: false,
    type: "sub_module",
    currentOrder: 1,
  });

  const isMentorPath = location.pathname.startsWith("/mentor");

  // Jika mentor -> balik ke /mentor (CourseManagement)
  // Jika admin -> balik ke /admin/courses (AdminCourseManagement)
  const backPath = isMentorPath ? "/mentor" : "/admin/courses";

  // 🔥 FIX PATH: Samakan dengan router.ts (pake 'courses' pake S)
  const rolePrefix = isMentorPath ? "mentor" : "admin";

  const closeModal = () =>
    setModalConfig({
      ...modalConfig,
      show: false,
      editData: undefined,
    });

  async function handleDelete(type: string, id: number) {
    if (!confirm(`Are you sure you want to delete this?`))
      return;
    try {
      await publicApiCall(`/admin/${type}/${id}`, {
        method: "DELETE",
      });
      onRefresh();
    } catch (error: any) {
      alert("Failed to delete: " + error.message);
    }
  }

  return (
    <div className="space-y-4 text-left">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-foreground">
          Course Curriculum
        </h2>

        <Button
          size="sm"
          onClick={() =>
            setModalConfig({
              show: true,
              type: "sub_module",
              currentOrder: (structure?.length || 0) + 1,
            })
          }
        >
          <Plus className="w-4 h-4 mr-1" /> Add Chapter
        </Button>
      </div>

      {structure?.map((module: any) => {
        const finalItems = [
          ...(module.lessons || []).map((l: any) => ({
            ...l,
            itemType: "lesson",
            globalId: l.lesson_id,
          })),
          ...(module.assessments || []).map((a: any) => ({
            ...a,
            itemType: "assessment",
            globalId: a.assessment_id,
          })),
        ].sort(
          (a, b) =>
            new Date(a.created_at).getTime() -
            new Date(b.created_at).getTime(),
        );

        return (
          <div
            key={module.sub_id}
            className="bg-card border border-border rounded-xl p-5 space-y-4 shadow-sm mb-4"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <div>
                  <span className="text-xs font-semibold text-primary tracking-widest">
                    Chapter {module.order_index}
                  </span>
                  <h3 className="font-semibold text-lg leading-tight">
                    {module.sub_title}
                  </h3>
                </div>

                <div className="flex gap-1">
                  <button
                    onClick={() =>
                      setModalConfig({
                        show: true,
                        type: "sub_module",
                        currentOrder: module.order_index,
                        editData: module,
                      })
                    }
                    className="p-1.5 hover:bg-primary/10 text-primary rounded-lg"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() =>
                      handleDelete("sub-modules", module.sub_id)
                    }
                    className="p-1.5 hover:bg-destructive/10 text-destructive rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setModalConfig({
                      show: true,
                      type: "lesson",
                      subId: module.sub_id,
                      currentOrder: finalItems.length + 1,
                    })
                  }
                >
                  <PlayCircle className="w-4 h-4 mr-1" /> Add
                  Lesson
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setModalConfig({
                      show: true,
                      type: "assessment",
                      subId: module.sub_id,
                      currentOrder: finalItems.length + 1,
                    })
                  }
                >
                  <Target className="w-4 h-4 mr-1" /> Add
                  Assessment
                </Button>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              {finalItems.length > 0 ? (
                finalItems.map((item: any) => (
                  <div
                    key={`${item.itemType}-${item.globalId}`}
                    className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-transparent hover:border-border transition-all group"
                  >
                    <div
                      className="flex items-center gap-4 cursor-pointer flex-1 min-w-0"
                      onClick={() =>
                        // 🔥 FIX: Pakai 'courses' (pake S) biar sama kayak router.ts
                        navigate(
                          `/${rolePrefix}/courses/${courseId}/learn/${item.itemType}/${item.globalId}`,
                        )
                      }
                    >
                      <div className="p-3 rounded-xl transition-colors bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary">
                        {item.itemType === "assessment" ? (
                          <Target className="w-5 h-5" />
                        ) : (
                          <FileText className="w-5 h-5" />
                        )}
                      </div>
                      <span className="text-sm font-semibold truncate tracking-tight">
                        {item.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="hidden sm:inline-block text-[10px] font-semibold uppercase text-muted-foreground bg-muted px-2 py-1 rounded">
                        {item.itemType === "lesson"
                          ? item.content_type
                          : item.type}
                      </span>

                      <div className="flex gap-1">
                        <button
                          onClick={() =>
                            setModalConfig({
                              show: true,
                              type: item.itemType,
                              subId: module.sub_id,
                              currentOrder: item.order_index,
                              editData: item,
                            })
                          }
                          className="p-1.5 hover:bg-primary/10 text-primary rounded-lg"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(
                              item.itemType === "lesson"
                                ? "lessons"
                                : "assessments",
                              item.globalId,
                            );
                          }}
                          className="p-1.5 hover:bg-destructive/10 text-destructive rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-[10px] text-muted-foreground px-4 py-2 text-center">
                  No contents yet.
                </p>
              )}
            </div>
          </div>
        );
      })}

      {modalConfig.show && (
        <CourseContentModal
          {...modalConfig}
          courseId={courseId || ""}
          onClose={closeModal}
          onSuccess={onRefresh}
        />
      )}
    </div>
  );
}