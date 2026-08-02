import { useState, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";
import { TrendingUp, Download, Phone } from "lucide-react";

export function ParticipantTracker({
  courseId,
}: {
  courseId: string | undefined;
}) {
  const [participants, setParticipants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadParticipantData() {
    try {
      setLoading(true);
      const [lessonsRes, assessmentsRes] = await Promise.all([
        supabase
          .from("lessons")
          .select("lesson_id, sub_modules!inner(course_id)")
          .eq("sub_modules.course_id", Number(courseId)),
        supabase
          .from("assessments")
          .select("assessment_id")
          .eq("course_id", Number(courseId)),
      ]);
      const totalItems =
        (lessonsRes.data?.length || 0) +
        (assessmentsRes.data?.length || 0);

      const { data, error } = await supabase
        .from("user_course_progress")
        .select(`*, users:user_id (name, email, phone_number)`)
        .eq("course_id", Number(courseId));
      if (error) throw error;

      const { data: contentProgress } = await supabase
        .from("user_content_progress")
        .select("user_id, is_completed")
        .eq("course_id", Number(courseId))
        .eq("is_completed", true);

      const mergedData = (data || []).map((p: any) => {
        const completedCount =
          contentProgress?.filter(
            (cp) => cp.user_id === p.user_id,
          ).length || 0;
        const realProgress =
          totalItems > 0
            ? Math.round((completedCount / totalItems) * 100)
            : 0;
        return { ...p, real_progress: realProgress };
      });

      setParticipants(mergedData);
    } catch (err) {
      console.error("Failed to load participants:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!courseId) return;

    loadParticipantData();

    const contentChannel = supabase
      .channel(`participant-content-${courseId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_content_progress",
          filter: `course_id=eq.${courseId}`,
        },
        () => {
          loadParticipantData();
        },
      )
      .subscribe();

    const courseChannel = supabase
      .channel(`participant-course-${courseId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_course_progress",
          filter: `course_id=eq.${courseId}`,
        },
        () => {
          loadParticipantData();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(contentChannel);
      supabase.removeChannel(courseChannel);
    };
  }, [courseId]);

  const handleDownloadCSV = () => {
    if (participants.length === 0) return;

    const headers = [
      "Nama Siswa",
      "Email",
      "No Telepon",
      "Progress (%)",
      "Skor Quiz",
      "Project",
      "Status",
    ];
    const delimiter = ";";

    const rows = participants.map((p) => [
      p.users?.name || "-",
      p.users?.email || "-",
      p.users?.phone_number || "-",
      `${p.real_progress}%`,
      p.accumulated_quiz_score || 0,
      p.final_project_score || 0,
      p.real_progress === 100 ? "Graduated" : "Learning",
    ]);

    const csvContent = [
      headers.join(delimiter),
      ...rows.map((row) =>
        row
          .map((val) => `"${String(val).replace(/"/g, '""')}"`)
          .join(delimiter),
      ),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Participants_Course_${courseId}_${Date.now()}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm text-left">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="p-4 text-[10px] font-semibold tracking-widest text-muted-foreground">
                Student Info
              </th>
              <th className="p-4 text-[10px] font-semibold tracking-widest text-center text-muted-foreground">
                Learning Progress
              </th>
              <th className="p-4 text-[10px] font-semibold tracking-widest text-center text-muted-foreground">
                Quiz Avg
              </th>
              <th className="p-4 text-[10px] font-semibold tracking-widest text-center text-muted-foreground">
                Final Project
              </th>
              <th className="p-4 text-[10px] font-semibold tracking-widest text-center text-muted-foreground">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="p-12 text-center animate-pulse text-sm text-muted-foreground italic"
                >
                  Analyzing progress...
                </td>
              </tr>
            ) : participants.length > 0 ? (
              participants.map((p: any) => (
                <tr
                  key={p.progress_id || p.user_id}
                  className="hover:bg-muted/20 transition-colors"
                >
                  <td className="p-4">
                    <div className="font-semibold text-slate-800 italic">
                      {p.users?.name || "Unknown Student"}
                    </div>
                    <div className="text-[10px] text-muted-foreground flex flex-col gap-0.5 mt-0.5 font-mono">
                      <span>{p.users?.email}</span>
                      {p.users?.phone_number && (
                        <span className="flex items-center gap-1 text-slate-400">
                          <Phone size={10} />{" "}
                          {p.users.phone_number}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold text-slate-700 italic">
                        {p.real_progress}%
                      </span>
                      <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-500"
                          style={{
                            width: `${p.real_progress}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <div className="inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-600 border border-amber-100">
                      {p.accumulated_quiz_score || 0}
                    </div>
                  </td>
                  <td className="p-4 text-center font-semibold text-slate-700">
                    {p.final_project_score || 0}
                  </td>
                  <td className="p-4 text-center">
                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-semibold tracking-widest border ${
                        p.real_progress === 100
                          ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                          : "bg-slate-50 text-slate-400 border-slate-100"
                      }`}
                    >
                      {p.real_progress === 100
                        ? "Graduated"
                        : "Learning"}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={5}
                  className="p-12 text-center text-muted-foreground text-sm italic"
                >
                  No students enrolled yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="p-2 bg-slate-50/80 text-muted-foreground flex items-center justify-between border-t border-border">
        <div className="flex items-center gap-2 text-[9px] italic font-medium tracking-tight">
          <TrendingUp className="w-3 h-3 text-primary" /> Data
          reflects live completion tracking
        </div>

        {participants.length > 0 && (
          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-border rounded-lg text-[10px] font-semibold text-slate-600 hover:text-primary hover:border-primary transition-all shadow-sm active:scale-95"
          >
            <Download size={12} />
            Download CSV
          </button>
        )}
      </div>
    </div>
  );
}