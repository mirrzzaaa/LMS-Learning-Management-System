import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import {
  ChevronLeft,
  BookOpen,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  PlayCircle,
} from "lucide-react";
import { Button } from "../Button";
import { motion } from "motion/react";
import { LoadingSpinner } from "../ui/LoadingSpinner";
import { Badge } from "../ui/Badge";

export default function VideoInsightPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [video, setVideo] = useState<any>(null);
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVideoAndCourse();
    window.scrollTo(0, 0);
  }, [id]);

  async function fetchVideoAndCourse() {
    try {
      setLoading(true);

      const { data: videoData, error: vError } = await supabase
        .from("public_videos")
        .select("*, categories(cat_name)")
        .eq("video_id", id)
        .single();

      if (vError) throw vError;
      setVideo(videoData);

      if (videoData.course_id) {
        const { data: courseData } = await supabase
          .from("courses")
          .select("*, categories(cat_name)")
          .eq("course_id", videoData.course_id)
          .single();
        setCourse(courseData);
      }
    } catch (err) {
      console.error("❌ Error loading insight:", err);
      navigate("/");
    } finally {
      setLoading(false);
    }
  }

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    let videoId = "";
    if (url.includes("youtube.com/watch?v=")) {
      videoId = url.split("v=")[1].split("&")[0];
    } else if (url.includes("youtu.be/")) {
      videoId = url.split("youtu.be/")[1].split("?")[0];
    }
    return videoId
      ? `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&showinfo=0`
      : url;
  };

  if (loading)
    return (
      <LoadingSpinner fullScreen text="Loading Insight..." />
    );

  return (
    <div className="min-h-screen bg-background pb-20 pt-28">
      {/* Tombol Back - Segaris dengan video */}
      <div className="max-w-6xl mx-auto px-6 mb-8">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="group gap-2 font-semibold text-[10px]"
        >
          <ChevronLeft
            size={16}
            className="transition-transform group-hover:-translate-x-1"
          />
          Back
        </Button>
      </div>

      <div className="max-w-6xl mx-auto px-6 space-y-12">
        {/* PLAYER AREA */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="aspect-video w-full bg-black rounded-[2rem] overflow-hidden shadow-2xl border-4 border-card relative"
        >
          <iframe
            src={getEmbedUrl(video.video_url)}
            className="w-full h-full"
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </motion.div>

        {/* CONTENT INFO - Sekarang menggunakan max-w-full agar segaris dengan video di atasnya */}
        <div className="w-full space-y-6">
          <div className="flex items-center gap-3">
            <Badge
              variant="primary"
              size="lg"
              className="font-semibold tracking-wider"
            >
              {video.categories?.cat_name || "General Insight"}
            </Badge>
            <div className="h-px flex-1 bg-border" />
          </div>

          <h1 className="text-4xl md:text-5xl font-semibold tracking-tighter leading-tight">
            {video.title}
          </h1>

          <p className="text-muted-foreground text-sm md:text-lg leading-relaxed opacity-80 whitespace-pre-line font-medium">
            {video.description}
          </p>
        </div>

        {/* PROMO COURSE SECTION */}
        {course && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-card border-2 border-primary/20 p-8 md:p-12 relative overflow-hidden group mt-10 rounded-[18px]"
          >
            <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-primary/5 rounded-full blur-[80px]" />

            <div className="relative z-10 flex flex-col lg:flex-row gap-12 items-center">
              <div className="w-full lg:w-[40%] aspect-video rounded-2xl overflow-hidden shadow-2xl border-2 border-border group-hover:border-primary/30 transition-colors">
                <img
                  src={
                    course.image_url ||
                    "https://via.placeholder.com/600x400"
                  }
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  alt={course.title}
                />
              </div>

              <div className="flex-1 space-y-6 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 text-primary font-semibold text-xs tracking-[0.3em]">
                  <Sparkles
                    size={18}
                    className="animate-pulse"
                  />{" "}
                  Recommended Academy Course
                </div>

                <h2 className="text-3xl md:text-4xl font-semibold leading-tight tracking-tighter">
                  Ready to master this topic completely?
                </h2>

                <p className="text-muted-foreground text-lg font-medium">
                  This insight video is an exclusive snippet
                  from our comprehensive course:{" "}
                  <span className="text-foreground font-semibold">
                    "{course.title}"
                  </span>
                  . Unlock full access to modules, interactive
                  quizzes, and official certification.
                </p>

                <div className="flex flex-col sm:flex-row gap-6 items-center lg:justify-start justify-center pt-2">
                  <Button
                    variant="primary"
                    size="lg"
                    className="gap-3 px-10 py-4 rounded-sm shadow-2xl shadow-primary/30 font-semibold tracking-widest text-sm"
                    onClick={() =>
                      navigate(
                        `/course-summary/${course.course_id}`,
                      )
                    }
                  >
                    Enroll Now <ArrowRight size={20} />
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}