import { motion } from "motion/react";
import { Target, BookOpen, Award, Users } from "lucide-react";

interface AdvantagesSectionProps {
  featuresRef?: React.RefObject<HTMLDivElement>;
}

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 100,
    },
  },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export function AdvantagesSection({
  featuresRef,
}: AdvantagesSectionProps) {
  const advantages = [
    {
      icon: Target,
      title: "Personalized Path",
      desc: "Curriculum that adapts to your skills automatically.",
      color: "text-secondary",
      bg: "bg-secondary/10",
      border: "hover:border-secondary/50",
    },
    {
      icon: BookOpen,
      title: "Track Progress",
      desc: "Detailed analytics and real-time performance insights.",
      color: "text-primary",
      bg: "bg-primary/10",
      border: "hover:border-primary/50",
    },
    {
      icon: Award,
      title: "Earn Certificates",
      desc: "Receive verified certificates to boost your portfolio.",
      color: "text-secondary",
      bg: "bg-secondary/10",
      border: "hover:border-secondary/50",
    },
    {
      icon: Users,
      title: "Community Support",
      desc: "Connect with peers and mentors for better collaboration.",
      color: "text-primary",
      bg: "bg-primary/10",
      border: "hover:border-primary/50",
    },
  ];

  return (
    <section
      ref={featuresRef}
      className="py-20 bg-slate-50/50 from-background to-muted/30"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-4xl md:text-5xl font-semibold mb-4">
            Why Choose{" "}
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Nortis AI Academy
            </span>
            ?
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Experience the future of learning with AI-enhanced
            education
          </p>
        </motion.div>

        {/* Responsive Grid System */}
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-10"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {advantages.map((feat, i) => (
            <motion.div
              key={i}
              variants={itemVariants}
              whileHover={{ y: -10 }}
              className={`group relative p-8 rounded-3xl ${feat.border} transition-all duration-300 hover:shadow-2xl`}
            >
              <div
                className={`w-16 h-16 ${feat.bg} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform ${feat.color}`}
              >
                <feat.icon className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-semibold mb-3">
                {feat.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feat.desc}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}