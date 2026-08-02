import { motion } from"motion/react";
import { AlertCircle, CheckCircle, Info, AlertTriangle, X } from"lucide-react";
import { ReactNode } from"react";

interface AlertProps {
  variant?:"success" |"error" |"warning" |"info";
  title?: string;
  children: ReactNode;
  onClose?: () => void;
  className?: string;
}

export function Alert({
  variant ="info",
  title,
  children,
  onClose,
  className ="",
}: AlertProps) {
  const variants = {
    success: {
      bg:"bg-green-50 dark:bg-green-900/20",
      border:"border-green-500",
      text:"text-green-800 dark:text-green-300",
      icon: CheckCircle,
      iconColor:"text-green-600 dark:text-green-400",
    },
    error: {
      bg:"bg-red-50 dark:bg-red-900/20",
      border:"border-red-500",
      text:"text-red-800 dark:text-red-300",
      icon: AlertCircle,
      iconColor:"text-red-600 dark:text-red-400",
    },
    warning: {
      bg:"bg-amber-50 dark:bg-amber-900/20",
      border:"border-amber-500",
      text:"text-amber-800 dark:text-amber-300",
      icon: AlertTriangle,
      iconColor:"text-amber-600 dark:text-amber-400",
    },
    info: {
      bg:"bg-blue-50 dark:bg-blue-900/20",
      border:"border-blue-500",
      text:"text-blue-800 dark:text-blue-300",
      icon: Info,
      iconColor:"text-blue-600 dark:text-blue-400",
    },
  };

  const config = variants[variant];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={`${config.bg} border-2 ${config.border} rounded-xl p-5 flex items-start gap-3 shadow-lg ${className}`}
    >
      <Icon className={`w-6 h-6 ${config.iconColor} mt-0.5 flex-shrink-0`} />
      <div className="flex-1">
        {title && (
          <h4 className={`font-semibold mb-1 ${config.text}`}>{title}</h4>
        )}
        <div className={`text-sm ${config.text} font-medium`}>{children}</div>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className={`${config.iconColor} hover:opacity-70 transition-opacity`}
        >
          <X className="w-5 h-5" />
        </button>
      )}
    </motion.div>
  );
}
