import React from "react";
import {
  User,
  Mail,
  BookOpen,
  CreditCard,
  ShieldCheck,
} from "lucide-react";
import { formatRupiah } from "/src/utils/formatPrice";

interface PaymentDetailCardProps {
  course: {
    title: string;
    price: number;
    image_url?: string | null; // Tambahkan null
  };
  user: {
    name?: string | null; // Tambahkan opsional/null
    email: string;
  };
}

export function PaymentDetailCard({
  course,
  user,
}: PaymentDetailCardProps) {
  return (
    <div className="space-y-6 text-left">
      {/* SECTION 1: USER ACCOUNT INFO */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-1 h-4 bg-primary rounded-full"></div>
          <h3 className="text-[11px] font-semibold tracking-[0.15em] text-muted-foreground">
            Student Account
          </h3>
        </div>

        <div className="bg-card border-2 border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <User size={24} />
            </div>
            <div>
              <p className="text-[10px] font-semibold text-muted-foreground tracking-tighter leading-none mb-1">
                Full Name
              </p>
              <p className="text-base font-semibold tracking-tight text-foreground">
                {user.name || "NORTIS STUDENT"} {/* Fallback */}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-4 border-t border-border/50">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Mail size={24} />
            </div>
            <div>
              <p className="text-[10px] font-semibold text-muted-foreground tracking-tighter leading-none mb-1">
                Email Registered
              </p>
              <p className="text-base font-semibold tracking-tight text-foreground break-all">
                {" "}
                {/* break-all untuk email panjang */}
                {user.email}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: PURCHASE SUMMARY */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-1 h-4 bg-primary rounded-full"></div>
          <h3 className="text-[11px] font-semibold tracking-[0.15em] text-muted-foreground">
            Purchase Summary
          </h3>
        </div>

        <div className="bg-card border-2 border-border rounded-2xl overflow-hidden shadow-sm group hover:border-primary/20 transition-all duration-300">
          <div className="flex flex-col md:flex-row">
            {/* Course Thumbnail */}
            <div className="w-full md:w-44 aspect-video md:h-auto bg-slate-900 shrink-0 relative overflow-hidden border-b md:border-b-0 md:border-r border-border/50">
              {course.image_url ? (
                <img
                  src={course.image_url}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  alt={course.title}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-900">
                  <BookOpen
                    className="text-white/10"
                    size={32}
                  />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
            </div>

            {/* Course Info */}
            <div className="p-5 flex flex-col justify-center flex-1">
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck
                  size={12}
                  className="text-primary"
                />{" "}
                {/* Ikon ganti ke Shield biar lebih 'secure' */}
                <span className="text-[9px] font-semibold text-primary tracking-widest">
                  Official Learning Path
                </span>
              </div>
              <h4 className="text-xl font-semibold tracking-tighter leading-tight text-foreground line-clamp-2">
                {" "}
                {/* line-clamp-2 agar judul panjang aman */}
                {course.title}
              </h4>
              <div className="mt-3 inline-flex items-center px-3 py-1 bg-primary/5 rounded-lg border border-primary/10 w-fit">
                <p className="text-lg font-semibold text-primary tracking-tight">
                  {course.price === 0
                    ? "FREE ACCESS"
                    : formatRupiah(course.price)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Security Note */}
      <div className="pt-2 px-1">
        <p className="text-[9px] text-muted-foreground leading-relaxed opacity-70">
          * Pastikan data di atas sudah benar. Kursus akan
          langsung terikat secara permanen dengan email{" "}
          <span className="font-semibold text-foreground underline decoration-primary/30">
            {user.email}
          </span>{" "}
          setelah transaksi berhasil.
        </p>
      </div>
    </div>
  );
}