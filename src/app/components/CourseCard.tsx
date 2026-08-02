import { Button } from "./Button";
import { motion } from "motion/react";
import { Users, Star } from "lucide-react";
import { useState } from "react";
import { Badge } from "./ui/Badge";
import { formatRupiah } from "../../utils/formatPrice";

interface CourseCardProps {
  title: string;
  category: string;
  description?: string;
  price: number;
  isPremium: boolean;
  imageUrl?: string;
  onEnroll: () => void;
  participantCount?: number;
  courseId?: string | number;
  averageRating?: number;
}

function PartialStars({ rating }: { rating: number }) {
  const clampedRating = Math.max(0, Math.min(5, rating));
  const starSize = "w-4 h-4";

  return (
    <div className="flex items-center gap-2">
      <div className="relative inline-flex items-center">
        <div className="flex items-center gap-0.5">
          {[...Array(5)].map((_, i) => (
            <Star
              key={`bg-${i}`}
              className={`${starSize} fill-slate-200 text-slate-200`}
              strokeWidth={0}
            />
          ))}
        </div>

        <div
          className="absolute inset-0 overflow-hidden select-none pointer-events-none"
          style={{ width: `${(clampedRating / 5) * 100}%` }}
        >
          <div className="flex items-center gap-0.5">
            {[...Array(5)].map((_, i) => (
              <Star
                key={`fg-${i}`}
                className={`${starSize} fill-amber-400 text-amber-400`}
                strokeWidth={0}
              />
            ))}
          </div>
        </div>
      </div>
      <span className="text-sm font-semibold text-slate-700 tracking-tighter leading-none">
        {rating > 0 ? rating.toFixed(1) : "N/A"}
      </span>
    </div>
  );
}

export function CourseCard({
  title,
  category,
  description,
  price,
  isPremium,
  imageUrl,
  onEnroll,
  participantCount = 0,
  averageRating = 0,
}: CourseCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      className="group relative h-full flex flex-col"
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      whileHover={{ y: -8 }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 20,
      }}
    >
      <div className="bg-card rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl transition-all border border-border h-full flex flex-col">
        {/* Image Section */}
        <div className="relative h-48 bg-muted overflow-hidden flex-shrink-0">
          {imageUrl ? (
            <motion.img
              src={imageUrl}
              alt={title}
              className="w-full h-full object-cover"
              animate={{ scale: isHovered ? 1.1 : 1 }}
              transition={{ duration: 0.4 }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary via-primary/80 to-primary/70">
              <span className="text-primary-foreground text-2xl font-semibold">
                AI
              </span>
            </div>
          )}

          <div
            className={`absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent transition-opacity duration-300 ${isHovered ? "opacity-100" : "opacity-0"}`}
          />

          {/* Premium Badge - Pakai Komponen Badge & Hapus Emoji */}
          {isPremium && (
            <div className="absolute top-3 right-3 z-10">
              <Badge
                variant="warning"
                size="sm"
                className="font-semibold shadow-lg"
              >
                Premium
              </Badge>
            </div>
          )}

          <motion.div
            className="absolute bottom-3 left-3 z-10"
            initial={{ y: 10, opacity: 0 }}
            animate={{
              y: isHovered ? 0 : 10,
              opacity: isHovered ? 1 : 0,
            }}
          >
            <div className="bg-white/95 backdrop-blur-md rounded-full px-3 py-1 flex items-center gap-1.5 shadow-sm border border-slate-200">
              <Users className="w-3 h-3 text-primary" />
              <span className="text-[10px] font-semibold text-slate-800">
                {participantCount.toLocaleString()} Students
              </span>
            </div>
          </motion.div>
        </div>

        {/* Content Body */}
        <div className="p-5 flex flex-col flex-grow">
          <div className="flex items-center justify-between mb-2.5">
            <Badge
              variant="primary"
              size="sm"
              className="font-semibold tracking-wider"
            >
              {category}
            </Badge>
          </div>

          <h3 className="text-lg font-semibold text-card-foreground line-clamp-1 leading-tight mb-1 group-hover:text-primary transition-colors">
            {title}
          </h3>

          <div className="mb-4">
            {description ? (
              <div
                className="text-xs text-muted-foreground line-clamp-2 leading-relaxed break-words"
                dangerouslySetInnerHTML={{
                  __html: description,
                }}
              />
            ) : (
              <p className="text-xs text-muted-foreground italic">
                No description available.
              </p>
            )}
          </div>

          <div className="mb-4 pb-3 border-b border-dashed border-border">
            <PartialStars rating={averageRating} />
          </div>

          <div className="flex items-end justify-between mt-auto">
            <div className="flex flex-col text-left">
              <span className="text-xl font-semibold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                {price === 0 ? "FREE" : formatRupiah(price)}
              </span>
              {price > 0 && (
                <span className="text-[10px] text-muted-foreground font-regular tracking-tighter">
                  One-time payment
                </span>
              )}
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onEnroll();
              }}
              className="rounded-xl px-5 font-semibold shadow-md hover:shadow-primary/25"
            >
              Enroll
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}