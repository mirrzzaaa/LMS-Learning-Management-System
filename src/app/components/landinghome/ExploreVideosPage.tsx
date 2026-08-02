import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import {
  Search,
  ChevronDown,
  Video,
  ArrowUpDown,
  FilterX,
  ChevronLeft,
  FileText,
  Play,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "../Button";
import { Badge } from "../ui/Badge";
import { PublicVideoPlayer } from "../public-video/PublicVideoPlayer";

// Helper to automatically get YouTube thumbnail
const getYouTubeThumbnail = (url: string) => {
  const regExp =
    /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://img.youtube.com/vi/${match[2]}/mqdefault.jpg`;
  }
  return null;
};

// SLIM CARD LIST COMPONENT (SLIM VERSION) - WIDE & SLEEK
function PublicVideoCardList({
  video,
  onPlay,
}: {
  video: any;
  onPlay: (v: any) => void;
}) {
  const isYouTube =
    video.video_url?.includes("youtube.com") ||
    video.video_url?.includes("youtu.be");
  const ytThumb = isYouTube
    ? getYouTubeThumbnail(video.video_url)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ x: 10, borderColor: "hsl(var(--primary))" }}
      className="group relative bg-card rounded-3xl border-2 border-border overflow-hidden transition-all duration-300"
    >
      <div className="flex flex-col md:flex-row items-stretch h-auto md:h-[180px]">
        {/* Left: Thumbnail (Wider in Wide Mode) */}
        <div
          className="relative w-full md:w-80 bg-slate-900 overflow-hidden cursor-pointer flex-shrink-0"
          onClick={() => onPlay(video)}
        >
          {video.thumbnail_url ? (
            <img
              src={video.thumbnail_url}
              alt={video.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : isYouTube && ytThumb ? (
            <img
              src={ytThumb}
              alt={video.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : video.video_url ? (
            <video
              className="w-full h-full object-cover"
              muted
              playsInline
              preload="metadata"
            >
              <source
                src={`${video.video_url}#t=0.1`}
                type="video/mp4"
              />
            </video>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Video className="w-10 h-10 text-white/10" />
            </div>
          )}

          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center shadow-xl">
              <Play
                className="text-white fill-white ml-1"
                size={20}
              />
            </div>
          </div>
        </div>

        {/* Right: Content (Lebar Banget) */}
        <div className="flex-1 p-6 flex flex-col justify-between text-left">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Badge
                variant="primary"
                size="sm"
                className="font-semibold tracking-wider"
              >
                {video.categories?.cat_name ||
                  "General Insight"}
              </Badge>
              <div className="flex items-center gap-2 text-slate-400">
                <FileText size={14} />
                <span className="text-[10px] font-semibold tracking-[0.2em] opacity-50">
                  Exclusive Content
                </span>
              </div>
            </div>

            <h3
              className="text-xl md:text-2xl font-semibold text-card-foreground leading-tight tracking-tighter cursor-pointer hover:text-primary transition-colors line-clamp-1"
              onClick={() => onPlay(video)}
            >
              {video.title}
            </h3>

            <p className="text-muted-foreground text-sm leading-relaxed line-clamp-2 font-medium max-w-4xl">
              {video.description ||
                "Enhance your technology insights with exclusive video content from Nortis AI Academy."}
            </p>
          </div>

          <div className="flex items-center justify-between mt-auto pt-4 border-t border-dashed border-border">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-semibold text-primary tracking-widest">
                  Stream Now
                </span>
                <div className="h-1 w-16 bg-primary/10 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-primary"
                    animate={{ width: ["0%", "100%"] }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                    }}
                  />
                </div>
              </div>
            </div>

            <Button
              variant="ghost"
              onClick={() => onPlay(video)}
              className="group/btn h-10 gap-3 font-semibold tracking-[0.1em] text-[14px] text-primary hover:bg-primary/5 px-4 rounded-full"
            >
              Watch Video
              <ArrowRight
                size={14}
                className="transition-transform group-hover/btn:translate-x-2"
              />
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function ExploreVideosPage() {
  const navigate = useNavigate();
  const [videos, setVideos] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<any>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState("all");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchVideos();
  }, [selectedCategory, sortBy]);

  async function fetchCategories() {
    const { data } = await supabase
      .from("categories")
      .select("*");
    if (data) setCategories(data);
  }

  async function fetchVideos() {
    try {
      setLoading(true);
      let query = supabase
        .from("public_videos")
        .select(`*, categories(cat_name)`)
        .eq("status", "published");
      if (selectedCategory !== "all")
        query = query.eq("cat_id", selectedCategory);
      if (sortBy === "newest")
        query = query.order("created_at", { ascending: false });
      else query = query.order("title", { ascending: true });

      const { data, error } = await query;
      if (error) throw error;
      setVideos(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const filteredVideos = videos.filter((v) =>
    v.title.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header Section - Changed to max-w-7xl */}
      <div className="bg-card border-b-2 border-border pt-32 pb-12 px-6 relative">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="absolute top-10 left-6">
            <Button
              variant="ghost"
              onClick={() => {
                // 🔥 Lurus: Langsung navigasi ke root dengan hash target PublicVideoSection
                navigate("/#PublicVideoSection");

                // Kasih delay dikit biar browser kelar pindah page, baru tembak scroll-nya
                setTimeout(() => {
                  const element = document.getElementById(
                    "PublicVideoSection",
                  );
                  if (element) {
                    element.scrollIntoView({
                      behavior: "smooth",
                    });
                  }
                }, 100);
              }}
              className="group gap-2 font-semibold text-[10px] tracking-[0.2em]"
            >
              <ChevronLeft
                size={16}
                className="transition-transform group-hover:-translate-x-1"
              />
              Back
            </Button>
          </div>

          <div className="text-center space-y-4">
            <h2 className="text-4xl md:text-5xl font-semibold mb-4">
              Nortis {""}
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Insight
              </span>
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Curated high-impact AI lessons. Master technology
              in minutes, designed for the next generation of
              creators.
            </p>
          </div>

          <div className="bg-card rounded-2xl border-2 border-border p-6 shadow-lg space-y-4 max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* 1. Search Input */}
              <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <input
                  type="text"
                  placeholder="Search insights..."
                  value={searchTerm}
                  onChange={(e) =>
                    setSearchTerm(e.target.value)
                  }
                  className="w-full pl-10 pr-4 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-sm transition-all"
                />
              </div>

              {/* 2. Category Filter */}
              <div className="relative">
                <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={selectedCategory}
                  onChange={(e) =>
                    setSelectedCategory(e.target.value)
                  }
                  className="w-full pl-10 pr-8 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-sm appearance-none cursor-pointer transition-all"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.cat_id} value={cat.cat_id}>
                      {cat.cat_name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>

              {/* 3. Sort Filter */}
              <div className="relative">
                <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full pl-10 pr-8 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-sm appearance-none cursor-pointer transition-all"
                >
                  <option value="newest">Recently Added</option>
                  <option value="az">A - Z Index</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              </div>

              <div className="hidden lg:block"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - max-w-7xl for Wide layout */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[180px] w-full bg-card rounded-[2rem] animate-pulse border-2 border-border"
              />
            ))}
          </div>
        ) : filteredVideos.length > 0 ? (
          <div className="flex flex-col gap-6">
            {filteredVideos.map((video) => (
              <PublicVideoCardList
                key={video.video_id}
                video={video}
                onPlay={(v) =>
                  navigate(`/video-insight/${v.video_id}`)
                }
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-32 bg-card rounded-[4rem] border-2 border-dashed border-border">
            <FilterX className="w-20 h-20 text-muted-foreground mx-auto mb-6 opacity-10" />
            <h3 className="text-3xl font-semibold tracking-tighter mb-4">
              No Insights Found
            </h3>
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("all");
              }}
              className="rounded-full px-10 py-6 font-regular text-xs tracking-widest border-2"
            >
              Reset All Filters
            </Button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedVideo && (
          <PublicVideoPlayer
            video={selectedVideo}
            onClose={() => setSelectedVideo(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}