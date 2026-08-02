import { useState, useEffect } from "react";
import { Button } from "../../components/Button";
import {
  CheckCircle,
  Eye,
  Clock,
  Check,
  X,
  Pause,
  AlertCircle,
  FileCheck,
  Film,
  BookOpen,
} from "lucide-react";
import { supabase } from "/src/utils/supabase-client";
import { AddCourseModal } from "../../components/coursemanagement/AddCourseModal";
import { PublicVideoModal } from "../../components/public-video/PublicVideoModal";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import {
  Table,
  TableRow,
  TableCell,
} from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { Card } from "../../components/ui/Card";
import { motion, AnimatePresence } from "motion/react";

export default function ContentApproval() {
  const [courses, setCourses] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] =
    useState<any>(null);
  const [selectedVideo, setSelectedVideo] = useState<any>(null);

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const stripHtml = (html: string) => {
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  };

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");
    if (sessionId) {
      loadAllData();
    } else {
      setLoading(false);
    }
  }, []);

  async function loadAllData() {
    try {
      setLoading(true);
      await Promise.all([loadCourses(), loadVideos()]);
    } finally {
      setLoading(false);
    }
  }

  async function loadCourses() {
    try {
      const { data, error } = await supabase
        .from("courses")
        .select(`*, mentor:mentor_id (name)`)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setCourses(
        (data || []).map((c) => ({
          ...c,
          mentor_name: c.mentor?.name || "Instructor",
        })),
      );
    } catch (err) {
      console.error(err);
    }
  }

  async function loadVideos() {
    try {
      const { data, error } = await supabase
        .from("public_videos")
        .select(`*, mentor:mentor_id (name)`)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setVideos(
        (data || []).map((v) => ({
          ...v,
          mentor_name: v.mentor?.name || "Instructor",
        })),
      );
    } catch (err) {
      console.error(err);
    }
  }

  async function handleStatusUpdate(
    id: any,
    type: "course" | "video",
    status: string,
  ) {
    const table =
      type === "course" ? "courses" : "public_videos";
    const idField =
      type === "course" ? "course_id" : "video_id";

    try {
      const { error } = await supabase
        .from(table)
        .update({ status })
        .eq(idField, id);
      if (error) throw error;
      setSuccess(
        `${type === "course" ? "Course" : "Video"} updated to ${status}!`,
      );
      loadAllData();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  }

  const pendingCourses = courses.filter(
    (c) => c.status === "pending",
  );
  const pendingVideos = videos.filter(
    (v) => v.status === "pending",
  );

  if (loading)
    return (
      <LoadingSpinner
        fullScreen
        text="Loading content for review..."
      />
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8 text-left italic">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="Content Approval"
          description="Review courses and videos from mentors"
          icon={CheckCircle}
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
            title="Total Pending"
            value={pendingCourses.length + pendingVideos.length}
            icon={Clock}
            color="warning"
          />
          <StatCard
            title="Live Courses"
            value={
              courses.filter((c) => c.status === "published")
                .length
            }
            icon={CheckCircle}
            color="success"
          />
          <StatCard
            title="Live Videos"
            value={
              videos.filter((v) => v.status === "published")
                .length
            }
            icon={Film}
            color="primary"
          />
        </div>

        {/* 1. COURSE APPROVAL QUEUE */}
        <Card
          title="Course Review Queue"
          action={
            <Badge variant="warning">
              {pendingCourses.length} Waiting
            </Badge>
          }
        >
          {pendingCourses.length === 0 ? (
            <div className="text-center py-10 opacity-60 italic">
              No courses waiting for approval.
            </div>
          ) : (
            /* 🔥 FIX: Tambahkan wrapper horizontal scroll */
            <div className="overflow-x-auto custom-scrollbar">
              <Table
                headers={[
                  "Course Title",
                  "Mentor",
                  "Status",
                  "Actions",
                ]}
              >
                {pendingCourses.map((course) => (
                  <TableRow key={course.course_id}>
                    <TableCell>
                      <div className="min-w-[200px]">
                        <p className="font-semibold tracking-tighter text-foreground leading-none mb-1">
                          {course.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground line-clamp-1 italic opacity-70">
                          {stripHtml(
                            course.description || "",
                          ).substring(0, 100)}
                          {stripHtml(course.description || "")
                            .length > 100
                            ? "..."
                            : ""}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">
                        {course.mentor_name}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="warning">
                        {course.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleStatusUpdate(
                              course.course_id,
                              "course",
                              "draft",
                            )
                          }
                        >
                          <X className="w-4 h-4 text-destructive" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleStatusUpdate(
                              course.course_id,
                              "course",
                              "published",
                            )
                          }
                        >
                          <Check className="w-4 h-4 text-green-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedCourse(course);
                            setShowReviewModal(true);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </Table>
            </div>
          )}
        </Card>

        {/* 2. VIDEO APPROVAL QUEUE */}
        <Card
          title="Video Review Queue"
          action={
            <Badge className="bg-purple-100 text-purple-700">
              {pendingVideos.length} Waiting
            </Badge>
          }
        >
          {pendingVideos.length === 0 ? (
            <div className="text-center py-10 opacity-60 italic">
              No videos waiting for approval.
            </div>
          ) : (
            /* 🔥 FIX: Tambahkan wrapper horizontal scroll */
            <div className="overflow-x-auto custom-scrollbar">
              <Table
                headers={[
                  "Video Title",
                  "Created By",
                  "Status",
                  "Actions",
                ]}
              >
                {pendingVideos.map((video) => (
                  <TableRow key={video.video_id}>
                    <TableCell>
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div className="w-10 h-10 rounded bg-muted overflow-hidden flex-shrink-0">
                          <img
                            src={video.thumbnail_url}
                            className="w-full h-full object-cover"
                            alt=""
                          />
                        </div>
                        <p className="font-medium">
                          {video.title}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">
                        {video.mentor_name}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="warning">
                        {video.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleStatusUpdate(
                              video.video_id,
                              "video",
                              "draft",
                            )
                          }
                        >
                          <X className="w-4 h-4 text-destructive" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleStatusUpdate(
                              video.video_id,
                              "video",
                              "published",
                            )
                          }
                        >
                          <Check className="w-4 h-4 text-green-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedVideo(video);
                            setShowVideoModal(true);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </Table>
            </div>
          )}
        </Card>

        {/* 3. ALL CONTENT OVERVIEW */}
        <Card title="All Assets Overview">
          <div className="overflow-x-auto custom-scrollbar">
            <Table
              headers={[
                "Type",
                "Content Title",
                "Created By",
                "Status",
                "Actions",
              ]}
            >
              {[
                ...courses.map((c) => ({
                  ...c,
                  asset_type: "course",
                })),
                ...videos.map((v) => ({
                  ...v,
                  asset_type: "video",
                })),
              ]
                .sort(
                  (a, b) =>
                    new Date(b.created_at).getTime() -
                    new Date(a.created_at).getTime(),
                )
                .map((item) => {
                  const isCourse = item.asset_type === "course";
                  const id = isCourse
                    ? item.course_id
                    : item.video_id;

                  return (
                    <TableRow key={`${item.asset_type}-${id}`}>
                      <TableCell>
                        {isCourse ? (
                          <div className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold tracking-wider bg-sky-100 text-sky-700 border border-sky-200 shadow-sm">
                            <BookOpen
                              size={12}
                              className="mr-1.5"
                            />{" "}
                            Course
                          </div>
                        ) : (
                          <div className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold tracking-wider bg-purple-100 text-purple-700 border border-purple-200 shadow-sm">
                            <Film
                              size={12}
                              className="mr-1.5"
                            />{" "}
                            Video
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="min-w-[200px]">
                          {/* 🔥 JUDUL DIPOTONG: Biar gak menuhi layar */}
                          <p className="font-semibold text-slate-800 tracking-tighter text-sm">
                            {item.title.length > 35
                              ? item.title.substring(0, 35) +
                                "..."
                              : item.title}
                          </p>
                          <p className="text-[10px] text-muted-foreground line-clamp-1 italic opacity-70">
                            {stripHtml(
                              item.description || "",
                            ).substring(0, 60)}
                            ...
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-slate-600 font-medium">
                          {item.mentor_name}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.status === "published"
                              ? "success"
                              : item.status === "pending"
                                ? "warning"
                                : "default"
                          }
                        >
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {/* 🔥 TOMBOL APPROVAL CEPAT */}
                          {item.status === "pending" && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() =>
                                  handleStatusUpdate(
                                    id,
                                    item.asset_type as any,
                                    "published",
                                  )
                                }
                              >
                                <Check className="w-4 h-4 text-green-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                onClick={() =>
                                  handleStatusUpdate(
                                    id,
                                    item.asset_type as any,
                                    "draft",
                                  )
                                }
                              >
                                <X className="w-4 h-4 text-destructive" />
                              </Button>
                            </>
                          )}

                          {/* Tombol Lihat Detail tetep ada */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                              if (isCourse) {
                                setSelectedCourse(item);
                                setShowReviewModal(true);
                              } else {
                                setSelectedVideo(item);
                                setShowVideoModal(true);
                              }
                            }}
                          >
                            <Eye className="w-4 h-4 text-slate-400 hover:text-primary" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
            </Table>
          </div>
        </Card>

        {showReviewModal && (
          <AddCourseModal
            onClose={() => {
              setShowReviewModal(false);
              setSelectedCourse(null);
            }}
            onSuccess={loadAllData}
            editCourse={selectedCourse}
          />
        )}
        {showVideoModal && (
          <PublicVideoModal
            onClose={() => {
              setShowVideoModal(false);
              setSelectedVideo(null);
            }}
            onSuccess={loadAllData}
            editData={selectedVideo}
          />
        )}
      </div>
    </div>
  );
}