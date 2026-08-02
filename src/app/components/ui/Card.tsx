import { motion } from"motion/react";
import { ReactNode } from"react";
import { LucideIcon } from"lucide-react";

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  title?: string;
  icon?: LucideIcon;
  action?: ReactNode;
}

export function Card({
  children,
  className ="",
  hover = true,
  title,
  icon: Icon,
  action,
}: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-card rounded-2xl border-2 border-border p-6 shadow-lg ${
        hover ?"hover:shadow-xl transition-shadow" :""
      } ${className}`}
    >
      {(title || Icon || action) && (
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                <Icon className="w-5 h-5 text-primary" />
              </div>
            )}
            {title && <h3 className="text-xl font-semibold">{title}</h3>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </motion.div>
  );
}
