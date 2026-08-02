import { motion } from "motion/react";
import { useNavigate } from "react-router"; // Tambahkan navigasi
import {
  Brain,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Mail,
  Phone,
  MapPin,
  Globe,
} from "lucide-react";

export function FooterSection() {
  const navigate = useNavigate();

  // 🔥 Fungsi Pintar: Bisa Smooth Scroll ke ID atau Pindah Halaman Path
  const handleLinkClick = (
    e: React.MouseEvent,
    path: string,
  ) => {
    if (path.startsWith("#")) {
      e.preventDefault();
      const element = document.querySelector(path);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      navigate(path);
    }
  };

  return (
    <footer className="bg-primary text-primary-foreground py-12 border-t border-secondary/20 italic text-left">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
          {/* Brand Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
          >
            <motion.div
              className="flex items-center cursor-pointer shrink-0 py-1"
              whileHover={{ scale: 1.05 }} // Hover scale dinaikin dikit biar berasa interaksinya
              whileTap={{ scale: 0.95 }}
              onClick={() =>
                navigate(isStudent ? "/student/home" : "/")
              }
            >
              <img
                src="https://nortis.ai/_assets/v11/4f1786c5f80d767f3e1b734a5857f13b1618ea9b.png"
                alt="Nortis AI Logo"
                /* 🔥 PERUBAHAN UKURAN:
       - Mobile: h-10 (40px)
       - Desktop (md): h-16 (64px) -> kalau kurang besar, ganti ke h-20 (80px)
    */
                className="h-10 md:h-16 w-auto object-contain transition-all duration-300"
              />
            </motion.div>
            <p className="text-primary-foreground/80 text-sm mb-4 leading-relaxed">
              Empowering learners worldwide with cutting-edge AI
              and technology education. Master the skills of
              tomorrow, today.
            </p>
            <div className="flex gap-3">
              {[
                { Icon: Globe, link: "https://nortis.ai/" },
                {
                  Icon: Instagram,
                  link: "https://www.instagram.com/nortis.ai",
                },
                {
                  Icon: Linkedin,
                  link: "https://www.linkedin.com/company/nortis-academy/",
                },
              ].map((item, index) => (
                <motion.a
                  key={index}
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 bg-primary-foreground/10 hover:bg-secondary hover:text-secondary-foreground rounded-lg flex items-center justify-center transition-all"
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <item.Icon className="w-4 h-4" />
                </motion.a>
              ))}
            </div>
          </motion.div>

          {/* Quick Links */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            <h3 className="text-lg font-semibold mb-4 tracking-widest text-secondary text-[#ffffff]">
              Quick Links
            </h3>
            <ul className="space-y-2 text-sm text-primary-foreground/80">
              {[
                { name: "Home", path: "#hero" },
                { name: "Explore Courses", path: "#courses" },
                {
                  name: "Nortis Insight",
                  path: "#public-videos",
                },
                { name: "Pricing Plans", path: "#pricing" },
                { name: "FAQ", path: "#faq" },
              ].map((link, index) => (
                <motion.li
                  key={index}
                  whileHover={{ x: 5 }}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                  }}
                >
                  <button
                    onClick={(e) =>
                      handleLinkClick(e, link.path)
                    }
                    className="hover:text-secondary transition-colors font-normal normal-case text-sm"
                  >
                    {link.name}
                  </button>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* Contact */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
          >
            <h3 className="text-lg font-semibold mb-4 tracking-widest text-secondary text-[#ffffff]">
              Contact Us
            </h3>
            <ul className="space-y-4 text-sm text-primary-foreground/80">
              <li className="flex items-start gap-3">
                <Mail className="w-5 h-5 flex-shrink-0 text-secondary" />
                <span className="font-medium">
                  marketing@nortis.academy
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="w-5 h-5 flex-shrink-0 text-secondary mt-1" />
                <div className="flex flex-col gap-1 text-left">
                  <span className="font-medium">
                    +62 878-7936-8622 (Admin)
                  </span>
                  <span className="font-medium">
                    +62 823-3757-6338 (CEO)
                  </span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 flex-shrink-0 text-secondary" />
                <span className="leading-relaxed">
                  Malang, Indonesia
                </span>
              </li>
            </ul>
          </motion.div>
        </div>

        {/* Bottom Bar */}
        <motion.div
          className="border-t border-primary-foreground/10 pt-8 mt-8 text-center"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
        >
          <p className="text-[10px] sm:text-xs font-medium text-primary-foreground/50 tracking-[0.1em]">
            © 2026 Powered by Indiekraf x Nortis AI .
            <br className="sm:hidden" /> All rights reserved. |
            Transforming education through AI innovation.
          </p>
        </motion.div>
      </div>
    </footer>
  );
}