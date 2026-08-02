import { useState, useEffect, useCallback } from "react";
import { supabase } from "/src/utils/supabase-client";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router";

import { Button } from "../Button";
import { PublicVideoCard } from "../public-video/PublicVideoCard";
import { PublicVideoPlayer } from "../public-video/PublicVideoPlayer";

export function PublicVideoSection() {
  const navigate = useNavigate();
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Default itemsToShow is 4 for Desktop
  const [itemsToShow, setItemsToShow] = useState(4);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640)
        setItemsToShow(1); // Mobile
      else if (window.innerWidth < 1024)
        setItemsToShow(2); // Tablet
      else setItemsToShow(4); // Desktop is 4
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () =>
      window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    fetchVideos();
  }, []);

  async function fetchVideos() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("public_videos")
        .select("*, categories(cat_name)")
        .eq("status", "published")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setVideos(data || []);
    } catch (err) {
      console.error("Error loading videos:", err);
    } finally {
      setLoading(false);
    }
  }

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) =>
      prev >= videos.length - itemsToShow ? 0 : prev + 1,
    );
  }, [videos.length, itemsToShow]);

  const prevSlide = () => {
    setCurrentIndex((prev) =>
      prev <= 0
        ? Math.max(0, videos.length - itemsToShow)
        : prev - 1,
    );
  };

  useEffect(() => {
    if (videos.length <= itemsToShow) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 6000);

    return () => clearInterval(interval);
  }, [videos.length, nextSlide, itemsToShow]);

  if (!loading && videos.length === 0) return null;

  return (
    <section
      id="public-videos"
      className="py-16 md:py-24 bg-slate-50/50 text-left overflow-hidden relative"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10 md:mb-14 flex flex-col gap-6">
          <div className="space-y-3 items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-3xl md:text-5xl font-semibold mb-2 tracking-tight">
                Nortis {""}
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  Insights
                </span>
              </h2>
              <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto">
                Dive into our curated AI micro-lessons. Master
                technology in minutes.
              </p>
            </motion.div>
          </div>

          {!loading && videos.length > 0 && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="flex justify-center md:justify-end w-full"
            >
              <Button
                variant="ghost"
                onClick={() => navigate("/explore-videos")}
                className="group gap-1 font-semibold normal-case tracking-tight text-[12px] h-auto py-2 hover:bg-transparent text-primary transition-all"
              >
                Explore Videos
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </Button>
            </motion.div>
          )}
        </div>

        <div className="relative group/container">
          {videos.length > itemsToShow && (
            <>
              <button
                onClick={prevSlide}
                className="absolute -left-2 md:-left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 md:w-12 md:h-12 bg-white/95 border-2 border-border rounded-full flex items-center justify-center shadow-xl hover:border-primary hover:text-primary transition-all hover:scale-110 active:scale-95"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                onClick={nextSlide}
                className="absolute -right-2 md:-right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 md:w-12 md:h-12 bg-white/95 border-2 border-border rounded-full flex items-center justify-center shadow-xl hover:border-primary hover:text-primary transition-all hover:scale-110 active:scale-95"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}

          <div className="overflow-hidden px-1 py-6">
            <motion.div
              className="flex gap-4 md:gap-6"
              animate={{
                // Calculation formula adjusted (1.5rem typically fits 4 columns)
                x: `calc(-${currentIndex * (100 / itemsToShow)}% - ${currentIndex * (itemsToShow === 4 ? 1.5 : 1)}rem)`,
              }}
              transition={{
                type: "spring",
                stiffness: 80,
                damping: 20,
              }}
            >
              {loading
                ? [1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      // Width loading state (25% minus gap)
                      className="min-w-[calc(100%-1rem)] sm:min-w-[calc(50%-1rem)] lg:min-w-[calc(25%-1.5rem)] aspect-[4/5] bg-muted/50 animate-pulse rounded-2xl flex-shrink-0"
                    />
                  ))
                : videos.map((video) => (
                    <div
                      key={video.video_id}
                      // Width original item (25% minus gap)
                      className="flex-shrink-0 w-[calc(100%)] sm:w-[calc(50%-1rem)] lg:w-[calc(25%-1.5rem)]"
                    >
                      <PublicVideoCard
                        video={video}
                        onPlay={(v) =>
                          navigate(
                            `/video-insight/${v.video_id}`,
                          )
                        }
                        showActions={false}
                      />
                    </div>
                  ))}
            </motion.div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedVideo && (
          <PublicVideoPlayer
            video={selectedVideo}
            onClose={() => setSelectedVideo(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}