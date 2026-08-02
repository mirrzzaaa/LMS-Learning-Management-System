import {
  Edit,
  Trash2,
  Globe,
  Lock,
  Video,
  Play,
  FileText,
  ArrowRight,
} from "lucide-react";
import { motion } from "motion/react";
import { Badge } from "../ui/Badge";
import { Button } from "../Button";

interface VideoData {
  video_id: number;
  title: string;
  video_url: string;
  thumbnail_url: string;
  status: string;
  description?: string;
  categories?: {
    cat_name: string;
  };
}

interface PublicVideoCardProps {
  video: VideoData;
  onEdit?: (video: VideoData) => void;
  onDelete?: (id: number) => void;
  onPlay: (video: VideoData) => void;
  showActions?: boolean;
}

const getYouTubeThumbnail = (url: string) => {
  const regExp =
    /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://img.youtube.com/vi/${match[2]}/mqdefault.jpg`;
  }
  return null;
};

// 🔥 KOMPONEN LIST: Format disamakan (Judul Normal, Deskripsi Rapat)
export function PublicVideoCardList({
  video,
  onPlay,
}: {
  video: VideoData;
  onPlay: (v: VideoData) => void;
}) {
  const isYouTube =
    video.video_url?.includes("youtube.com") ||
    video.video_url?.includes("youtu.be");
  const ytThumb = isYouTube
    ? getYouTubeThumbnail(video.video_url)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ x: 5 }}
      className="group relative bg-card rounded-xl border border-border overflow-hidden hover:shadow-lg transition-all duration-300 h-full"
    >
      <div className="flex flex-row items-stretch h-[120px]">
        <div
          className="relative w-32 bg-slate-900 overflow-hidden cursor-pointer flex-shrink-0"
          onClick={() => onPlay(video)}
        >
          {video.thumbnail_url ? (
            <img
              src={video.thumbnail_url}
              className="w-full h-full object-cover"
              alt=""
            />
          ) : isYouTube && ytThumb ? (
            <img
              src={ytThumb}
              className="w-full h-full object-cover"
              alt=""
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
            <div className="w-full h-full flex items-center justify-center bg-slate-900">
              <Video className="w-6 h-6 text-white/10" />
            </div>
          )}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Play className="text-white fill-white" size={12} />
          </div>
        </div>

        <div className="flex-1 p-3 flex flex-col justify-between text-left border-l border-border min-w-0">
          <div className="overflow-hidden">
            <Badge
              variant="primary"
              size="sm"
              className="font-semibold tracking-tighter scale-75 origin-left mb-1"
            >
              {video.categories?.cat_name || "General"}
            </Badge>
            {/* 🔥 Judul Normal (Bukan Uppercase) */}
            <h3 className="text-sm font-semibold text-card-foreground leading-tight tracking-tight line-clamp-1 mb-1">
              {video.title}
            </h3>
            {/* 🔥 Deskripsi Paragraf Rapat */}
            <div
              className="text-muted-foreground text-[10px] leading-snug line-clamp-2 font-medium"
              dangerouslySetInnerHTML={{
                __html: video.description || "",
              }}
            />
          </div>
          <Button
            variant="ghost"
            onClick={() => onPlay(video)}
            className="h-4 gap-1 font-semibold text-[8px] tracking-[0.2em] text-primary hover:bg-transparent p-0 w-fit"
          >
            Watch <ArrowRight size={8} />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// 🔥 KOMPONEN KOTAK: Format disamakan (Judul Normal, Deskripsi Rapat)
export function PublicVideoCard({
  video,
  onEdit,
  onDelete,
  onPlay,
  showActions = true,
}: PublicVideoCardProps) {
  const isYouTube =
    video.video_url?.includes("youtube.com") ||
    video.video_url?.includes("youtu.be");
  const ytThumb = isYouTube
    ? getYouTubeThumbnail(video.video_url)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -4 }}
      className="group relative h-full flex flex-col"
    >
      <div className="bg-card rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all border border-border h-full flex flex-col">
        <div
          className="relative h-44 bg-slate-900 overflow-hidden flex-shrink-0 cursor-pointer"
          onClick={() => onPlay(video)}
        >
          {video.thumbnail_url ? (
            <img
              src={video.thumbnail_url}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              alt=""
            />
          ) : isYouTube && ytThumb ? (
            <img
              src={ytThumb}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              alt=""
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
            <div className="w-full h-full flex items-center justify-center bg-slate-900">
              <Video className="w-10 h-10 text-white/20" />
            </div>
          )}

          {showActions && (
            <div className="absolute top-3 right-3 z-10">
              <Badge
                variant={
                  video.status === "published"
                    ? "success"
                    : "warning"
                }
                size="sm"
                className="font-semibold shadow-lg"
              >
                {video.status}
              </Badge>
            </div>
          )}
        </div>

        <div className="p-5 flex flex-col flex-grow">
          <div className="mb-2">
            <Badge
              variant="primary"
              size="sm"
              className="font-semibold tracking-wider"
            >
              {video.categories?.cat_name || "Insight"}
            </Badge>
          </div>

          {/* 🔥 Judul Normal (Bukan Uppercase) */}
          <h3
            className="text-lg font-semibold text-card-foreground line-clamp-1 leading-tight mb-2 group-hover:text-primary transition-colors tracking-tight cursor-pointer"
            onClick={() => onPlay(video)}
          >
            {video.title}
          </h3>

          {/* 🔥 Deskripsi Paragraf (Tanpa space berlebih / leading-relaxed diganti leading-snug) */}
          <div
            className="text-xs text-muted-foreground line-clamp-2 leading-snug mb-4 h-8 overflow-hidden"
            dangerouslySetInnerHTML={{
              __html:
                video.description ||
                "No description available.",
            }}
          />

          {showActions ? (
            <div className="flex gap-2 mt-auto h-10">
              <Button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit?.(video);
                }}
                variant="ghost"
                className="flex-1 border-2 border-primary"
              >
                <Edit className="w-4 h-5 mr-2" /> Edit
              </Button>
              <Button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete?.(video.video_id);
                }}
                variant="ghost"
                className="text-destructive border-2 border-primary"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="mt-auto pt-3 border-t border-dashed border-border flex items-center justify-between">
              <span className="text-[9px] font-semibold text-slate-400 tracking-[0.2em]"></span>
              <div
                className="flex items-center gap-1 group/btn cursor-pointer"
                onClick={() => onPlay(video)}
              >
                <span className="text-[9px] font-regular text-primary tracking-widest transition-all group-hover:mr-1">
                  Watch
                </span>
                <ArrowRight
                  size={10}
                  className="text-primary"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}