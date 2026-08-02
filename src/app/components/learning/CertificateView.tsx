import { useRef, useState, useEffect } from"react";
import { Download } from"lucide-react";
import { Button } from"../Button";
import html2canvas from"html2canvas";
import { jsPDF } from"jspdf";

interface CertificateProps {
  studentName: string;
  courseTitle: string;
  completionDate?: string; // tanggal selesai, misal"25 - 29 November 2025"
}

// Generate nomor sertifikat unik per user berdasarkan kombinasi nama + course
function generateCertNumber(
  studentName: string,
  courseTitle: string,
  date: Date = new Date(),
): string {
  const combined = studentName +"|" + courseTitle;
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash * 31 + combined.charCodeAt(i)) & 0xffff;
  }
  const seq = String((hash % 900) + 100).padStart(3,"0"); // 100–999

  const romanMonths = [
"I",
"II",
"III",
"IV",
"V",
"VI",
"VII",
"VIII",
"IX",
"X",
"XI",
"XII",
  ];
  const month = romanMonths[date.getMonth()];
  const year = date.getFullYear();

  return `NO. ${seq} / NORTIS / ${month} / ${year}`;
}

interface CertContentProps {
  studentName: string;
  courseTitle: string;
  completionDate?: string;
  certNumber: string;
  bgUrl: string | null;
  logoUrl: string | null;
}

function CertContent({
  studentName,
  courseTitle,
  completionDate,
  certNumber,
  bgUrl,
  logoUrl,
}: CertContentProps) {
  const today = new Date();
  const displayDate =
    completionDate ||
    today.toLocaleDateString("id-ID", {
      day:"numeric",
      month:"long",
      year:"numeric",
    });

  // Auto kapital nama depan (Setiap kata diawali huruf besar)
  const formattedName = studentName
    ? studentName
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
    :"Nama Peserta";

  return (
    <div
      style={{
        width:"297mm",
        height:"210mm",
        position:"relative",
        overflow:"hidden",
        backgroundColor:"#ffffff",
        fontFamily:"Montserrat",
        WebkitPrintColorAdjust:"exact",
        printColorAdjust:"exact",
      }}
    >
      {/* Background */}
      <img
        src={bgUrl ||""}
        alt="bg"
        crossOrigin="anonymous"
        style={{
          position:"absolute",
          top: 0,
          left: 0,
          width:"100%",
          height:"100%",
          objectFit:"cover",
        }}
      />

      {/* Konten — Posisi lebih naik dan lebih kiri */}
      <div
        style={{
          position:"absolute",
          top:"-40px", // Menaikkan seluruh blok konten ke atas
          left:"180px", // Menggeser lebih ke kiri (dari 240px ke 220px)
          right: 0,
          height:"100%",
          display:"flex",
          flexDirection:"column",
          justifyContent:"center",
          alignItems:"center",
          textAlign:"center",
          padding:"0px 40px 60px 32px",
          color:"#1a1a1a",
        }}
      >
        {/* Logo kanan atas - disesuaikan agar tidak terlalu jauh */}
        <div
          style={{
            position:"absolute",
            top:"45px",
            right:"40px",
          }}
        >
          <img
            src={logoUrl ||""}
            alt="Nortis Logo"
            crossOrigin="anonymous"
            style={{
              height:"70px", // 🔥 Diperbesar dari 48px ke 60px
              objectFit:"contain",
            }}
          />
        </div>

        {/* SERTIFIKAT heading — Lebih besar, naik ke atas, warna solid primary */}
        <h1
          style={{
            fontSize:"82px", // Ukuran diperbesar dari 62px
            fontWeight:"1500",
            color:"#094F40", // Warna primary solid
            letterSpacing:"0.05em",
            marginTop:"-60px",
            lineHeight: 1,
            margin:"0 0 0px 0",
            textTransform:"",
            fontStyle:"normal",
            fontFamily:"Arial, sans-serif",
          }}
        >
          SERTIFIKAT
        </h1>

        {/* Nomor sertifikat — DI BAWAH heading */}
        <p
          style={{
            fontSize:"30px",
            fontWeight:"300", // Pakai 500 atau 400 biar"light" secara tekstur font
            color:"#333333",
            letterSpacing:"0.12em",
            margin:"0 0 20px 0",
            fontStyle:"normal",
          }}
        >
          {certNumber}
        </p>

        {/* Dengan bangga */}
        <p
          style={{
            fontSize:"20px",
            fontWeight:"600",
            color:"#333333",
            letterSpacing:"0.12em",
            margin:"0 0 8px 0",
            fontStyle:"normal",
          }}
        >
          Dengan bangga diberikan kepada
        </p>

        {/* Nama — Formatted Capital Case */}
        <h2
          style={{
            fontSize:"50px",
            fontWeight:"700",
            color:"#333333",
            letterSpacing:"0.12em",
            margin:"0 0 15px 0",
            fontStyle:"normal",
            fontFamily:"Arial, sans-serif",
          }}
        >
          {formattedName}
        </h2>

        {/* Garis bawah nama */}
        <div
          style={{
            width:"450px",
            height:"1px",
            backgroundColor:"#d1d5db",
            marginBottom:"12px",
          }}
        />

        {/* Sebagai PESERTA */}
        <p
          style={{
            fontSize:"20px",
            fontWeight:"300",
            color:"#333333",
            letterSpacing:"0.12em",
            margin:"0 0 10px 0", //  Ubah jadi 0px biar nempel ke bawah
            fontStyle:"normal",
            lineHeight: 1, // 🔥 Tambahkan ini biar area teks gak lebar ke atas-bawah
          }}
        >
          sebagai
        </p>
        <p
          style={{
            fontSize:"40px",
            fontWeight:"900",
            color:"#094F40",
            fontStyle:"normal",
            margin:"0 0 10px 0", // 🔥 Kasih margin kecil aja buat jarak ke deskripsi
            lineHeight: 1,
          }}
        >
          PESERTA
        </p>

        {/* Deskripsi course */}
        <p
          style={{
            fontSize:"18px",
            fontWeight:"300",
            color:"#333333",
            margin:"0 0 0px 0", // 🔥 Ubah jadi 0px biar nempel ke nama program
            fontStyle:"normal",
            lineHeight: 1,
          }}
        >
          atas partisipasi aktif dan menyelesaikan Program
        </p>
        <p
          style={{
            fontSize:"25px",
            fontWeight:"800",
            color:"#1a1a1a",
            margin:"0 0 0px 0",
            maxWidth:"480px",
            lineHeight: 1.1, // 🔥 Perkecil line-height biar kalau judulnya 2 baris tetep dempet
            fontStyle:"normal",
          }}
        >
          Program {courseTitle ||"Nama Program"}
        </p>

        {/* Tanggal di atas TTD */}
        <div
          style={{
            position:"absolute",
            bottom:"165px", // 🔥 Kurangi dari 75px ke 30px biar lebih turun

            display:"flex",
            flexDirection:"column",
            alignItems:"center",
          }}
        >
          <p
            style={{
              fontSize:"18px",
              color:"#333",
              margin:"0",
              fontStyle:"normal",
              fontWeight:"600",
            }}
          >
            Malang, {displayDate}
          </p>
        </div>
      </div>
    </div>
  );
}

export const CertificateView = ({
  studentName,
  courseTitle,
  completionDate,
}: CertificateProps) => {
  const certificateRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [bgUrl, setBgUrl] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const certNumber = generateCertNumber(
    studentName,
    courseTitle,
  );

  useEffect(() => {
    fetch(
"https://qwylaetghgoiqvggumrj.supabase.co/storage/v1/object/public/assets/nma.png",
    )
      .then((r) => r.blob())
      .then((blob) => setBgUrl(URL.createObjectURL(blob)))
      .catch(() => setBgUrl(null));

    fetch(
"https://qwylaetghgoiqvggumrj.supabase.co/storage/v1/object/public/assets/NORTISAI-PAHLAWAN-AIMU%20LOGO.png",
    )
      .then((r) => r.blob())
      .then((blob) => setLogoUrl(URL.createObjectURL(blob)))
      .catch(() => setLogoUrl(null));
  }, []);

  const handleDownloadPDF = async () => {
    if (!certificateRef.current) return;
    try {
      setIsGenerating(true);
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const canvas = await html2canvas(certificateRef.current, {
        scale: 3, // Peningkatan skala untuk kualitas cetak lebih baik
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor:"#ffffff",
      });

      const imgData = canvas.toDataURL("image/png", 1.0);
      const pdf = new jsPDF({
        orientation:"landscape",
        unit:"mm",
        format:"a4",
      });

      pdf.addImage(
        imgData,
"PNG",
        0,
        0,
        297,
        210,
        undefined,
"FAST",
      );
      pdf.save(
        `Nortis_Certificate_${studentName.replace(/\s+/g,"_")}.pdf`,
      );
    } catch (error) {
      console.error("❌ Error generating PDF:", error);
      alert("Gagal generate sertifikat. Coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center py-10">
      <div
        style={{
          transform:"scale(var(--cert-scale, 0.75))",
          transformOrigin:"top center",
          marginBottom:
"calc((210mm * var(--cert-scale, 0.75)) - 210mm)",
        }}
      >
        <CertContent
          studentName={studentName}
          courseTitle={courseTitle}
          completionDate={completionDate}
          certNumber={certNumber}
          bgUrl={bgUrl}
          logoUrl={logoUrl}
        />
      </div>

      <div
        ref={certificateRef}
        style={{
          position:"fixed",
          left:"-9999px",
          top: 0,
          width:"297mm",
          height:"210mm",
        }}
      >
        <CertContent
          studentName={studentName}
          courseTitle={courseTitle}
          completionDate={completionDate}
          certNumber={certNumber}
          bgUrl={bgUrl}
          logoUrl={logoUrl}
        />
      </div>

      <Button
        variant="primary"
        size="lg"
        onClick={handleDownloadPDF}
        disabled={isGenerating}
        className="mt-8 gap-3 px-12 py-6 rounded-2xl shadow-xl hover:scale-105 transition-all font-semibold tracking-widest disabled:opacity-50"
      >
        {isGenerating ? (
          <>
            <div className="w-5 h-5 border-4 border-white border-t-transparent rounded-full animate-spin" />
            Generating PDF...
          </>
        ) : (
          <>
            <Download className="w-5 h-5" />
            Download Sertifikat PDF
          </>
        )}
      </Button>

      <style>{`
        :root { --cert-scale: 0.75; }
        @media (max-width: 1400px) { :root { --cert-scale: 0.6; } }
        @media (max-width: 1100px) { :root { --cert-scale: 0.5; } }
        @media (max-width: 768px) { :root { --cert-scale: 0.35; } }
      `}</style>
    </div>
  );
};