import { X } from "lucide-react";
import { motion } from "motion/react";
import { getEmbedUrl } from "../../../../utils/video-utils";

interface PublicVideoPlayerProps {
  video: {
    title: string;
    video_url: string;
  };
  onClose: () => void;
}

export function PublicVideoPlayer({
  video,
  onClose,
}: PublicVideoPlayerProps) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative w-full max-w-5xl aspect-video bg-black rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white/10"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-white/20 text-white rounded-full transition-all"
        >
          <X size={24} />
        </button>

        <iframe
          src={`${getEmbedUrl(video.video_url)}?autoplay=1`}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title={video.title}
        />
      </motion.div>
    </div>
  );
}