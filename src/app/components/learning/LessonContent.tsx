import React from "react";
import { FileText, ExternalLink } from "lucide-react";
import { Button } from "../Button";
import "react-quill/dist/quill.snow.css";

interface LessonContentProps {
  contentType: string;
  contentUrl: string;
  contentText: string;
  getEmbedUrl: (url: string) => string;
}

export function LessonContent({
  contentType,
  contentUrl,
  contentText,
  getEmbedUrl,
}: LessonContentProps) {
  const url = contentUrl?.toLowerCase() || "";

  const isVideo =
    contentType === "video" ||
    url.includes("youtube.com") ||
    url.includes("youtu.be") ||
    url.includes("drive.google.com"); // ← TAMBAHAN

  const isFile =
    contentType === "file" ||
    contentType === "document" ||
    contentType === "pdf";

  // ← TAMBAHAN: resolve embed URL, handle Google Drive secara lokal
  const resolvedEmbedUrl = (() => {
    if (!contentUrl) return "";
    const driveMatch = contentUrl.match(
      /drive\.google\.com\/file\/d\/([^/]+)/,
    );
    if (driveMatch) {
      return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
    }
    return getEmbedUrl(contentUrl);
  })();

  return (
    <div className="h-full bg-background">
      {isFile && contentUrl ? (
        <div className="flex flex-col items-center justify-center h-full p-10 text-center animate-in fade-in zoom-in duration-300">
          <div className="w-24 h-24 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 ring-8 ring-primary/5">
            <FileText className="w-12 h-12 text-primary" />
          </div>
          <h3 className="text-2xl font-semibold mb-3 text-slate-800 tracking-tight">
            Document Available
          </h3>
          <p className="text-muted-foreground mb-8 leading-relaxed max-w-md font-medium">
            This material is in document format. Click below to
            open and start learning.
          </p>
          <Button
            variant="primary"
            size="lg"
            className="flex items-center gap-3 px-10 py-6 rounded-2xl shadow-xl shadow-primary/20 hover:scale-105 transition-transform"
            onClick={() => window.open(contentUrl, "_blank")}
          >
            Go to the Link <ExternalLink className="w-5 h-5" />
          </Button>
        </div>
      ) : isVideo && contentUrl ? (
        <div className="w-full h-full bg-black flex items-center justify-center rounded-2xl overflow-hidden shadow-2xl">
          <iframe
            src={resolvedEmbedUrl} // ← GANTI dari getEmbedUrl(contentUrl)
            className="w-full h-full"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          ></iframe>
        </div>
      ) : contentText ? (
        <div className="h-full overflow-y-auto custom-scrollbar">
          <div className="max-w-4xl mx-auto p-8">
            <div
              className="prose prose-slate max-w-none ql-editor bg-card border-2 border-border rounded-2xl p-8 shadow-sm"
              dangerouslySetInnerHTML={{ __html: contentText }}
            />
          </div>
        </div>
      ) : (
        <div className="h-full flex flex-col items-center justify-center text-center p-12">
          <div className="w-20 h-20 bg-muted rounded-2xl flex items-center justify-center mb-6">
            <FileText className="w-10 h-10 text-muted-foreground opacity-50" />
          </div>
          <h3 className="text-xl font-semibold mb-2">
            No Content Available
          </h3>
          <p className="text-muted-foreground">
            This lesson doesn't have any content yet.
          </p>
        </div>
      )}
    </div>
  );
}