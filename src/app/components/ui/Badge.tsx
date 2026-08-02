import { motion } from "motion/react";

interface BadgeProps {
  children: React.ReactNode;
  variant?:
    | "default"
    | "primary"
    | "secondary"
    | "success"
    | "warning"
    | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
  onClick?: () => void;
}

export function Badge({
  children,
  variant = "default",
  size = "md",
  className = "",
  onClick,
}: BadgeProps) {
  const variants = {
    default: "bg-muted text-muted-foreground",
    primary:
      "bg-primary/10 text-primary border border-primary/20",
    secondary:
      "bg-secondary/10 text-secondary border border-secondary/20",
    success:
      "bg-green-50 text-green-700 border border-green-200 dark:bg-green-900/20 dark:text-green-400",
    warning:
      "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400",
    danger:
      "bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-400",
  };

  const sizes = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-3 py-1 text-sm",
    lg: "px-4 py-1.5 text-base",
  };

  return (
    <motion.span
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      onClick={onClick}
      className={`inline-flex items-center rounded-lg font-medium ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </motion.span>
  );
}