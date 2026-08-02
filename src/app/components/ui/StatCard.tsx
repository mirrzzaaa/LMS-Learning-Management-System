import { motion } from"motion/react";
import { LucideIcon } from"lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?:"primary" |"secondary" |"success" |"warning";
  description?: string;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  color ="primary",
  description,
}: StatCardProps) {
  const colors = {
    primary: {
      bg:"from-primary to-primary/80",
      icon:"bg-primary/10 text-primary",
    },
    secondary: {
      bg:"from-secondary to-secondary/80",
      icon:"bg-secondary/10 text-secondary",
    },
    success: {
      bg:"from-green-600 to-green-500",
      icon:"bg-green-100 text-green-600",
    },
    warning: {
      bg:"from-amber-600 to-amber-500",
      icon:"bg-amber-100 text-amber-600",
    },
  };

  const config = colors[color];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -4 }}
      className="bg-card rounded-2xl border-2 border-border p-6 shadow-lg hover:shadow-xl transition-all"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground font-medium mb-2">
            {title}
          </p>
          <h3 className="text-3xl font-semibold text-foreground mb-1">{value}</h3>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
          {trend && (
            <div className="flex items-center gap-1 mt-2">
              <span
                className={`text-xs font-semibold ${
                  trend.isPositive ?"text-green-600" :"text-red-600"
                }`}
              >
                {trend.isPositive ?"↑" :"↓"} {Math.abs(trend.value)}%
              </span>
              <span className="text-xs text-muted-foreground">vs last month</span>
            </div>
          )}
        </div>
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center ${config.icon}`}
        >
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </motion.div>
  );
}
