import { motion } from"motion/react";
import { LucideIcon } from"lucide-react";

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  gradient?: boolean;
}

export function PageHeader({
  title,
  description,
  icon: Icon,
  action,
  gradient = true,
}: PageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8"
    >
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          {Icon && (
            <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary/80 rounded-xl flex items-center justify-center shadow-lg">
              <Icon className="w-6 h-6 text-primary-foreground" />
            </div>
          )}
          <div>
            <h1
              className={`text-4xl font-semibold mb-2 ${
                gradient
                  ?"bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent"
                  :"text-foreground"
              }`}
            >
              {title}
            </h1>
            {description && (
              <p className="text-muted-foreground text-lg">{description}</p>
            )}
          </div>
        </div>
        {action && <div>{action}</div>}
      </div>
    </motion.div>
  );
}
