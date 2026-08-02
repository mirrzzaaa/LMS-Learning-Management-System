import { useState, useEffect } from "react";
import { supabase } from "/src/utils/supabase-client";
import { Button } from "../../components/Button";
import {
  Video,
  Plus,
  Search,
  Filter,
  Clapperboard,
  Globe,
  Lock,
} from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useAuth } from "../../contexts/AuthContext";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import { Card } from "../../components/ui/Card";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { Input } from "../../components/ui/Input";

import { PublicVideoCard } from "../../components/public-video/PublicVideoCard";
import { PublicVideoModal } from "../../components/public-video/PublicVideoModal";
import { PublicVideoPlayer } from "../../components/public-video/PublicVideoPlayer";

export default function MentorPublicVideoManagement() {
  const { user, loading: authLoading } = useAuth();
  const [videos, setVideos] = useState<any[]>([]);
  const [filteredVideos, setFilteredVideos] = useState<any[]>(
    [],
  );
  const [allCategories, setAllCategories] = useState<string[]>(
    [],
  );

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingVideo, setEditingVideo] = useState<any>(null);
  const [playingVideo, setPlayingVideo] = useState<any>(null);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id");

    // Kita cek authLoading selesai dulu
    if (!authLoading) {
      if (sessionId) {
        fetchVideos();
        fetchCategories();
      } else {
        setLoading(false);
      }
    }
  }, [authLoading]);

  useEffect(() => {
    filterVideos();
  }, [videos, searchTerm, statusFilter, categoryFilter]);

  async function fetchCategories() {
    try {
      const { data } = await supabase
        .from("categories")
        .select("cat_name");
      if (data) setAllCategories(data.map((c) => c.cat_name));
    } catch (err) {
      console.error("Gagal load kategori:", err);
    }
  }

  async function fetchVideos() {
    try {
      if (!user) return;
      setLoading(true);

      // 🔥 Perbedaan Utama: Mentor cuma tarik video miliknya sendiri
      const { data, error: fetchError } = await supabase
        .from("public_videos")
        .select("*, categories(cat_name)")
        .eq("mentor_id", user.id) // Filter berdasarkan ID mentor yang login
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;
      setVideos(data || []);
    } catch (err: any) {
      setError("Failed to load your video library");
    } finally {
      setLoading(false);
    }
  }

  function filterVideos() {
    let result = [...videos];

    if (searchTerm) {
      result = result.filter((v) =>
        v.title
          .toLowerCase()
          .includes(searchTerm.toLowerCase()),
      );
    }

    if (statusFilter !== "all") {
      result = result.filter((v) => v.status === statusFilter);
    }

    if (categoryFilter !== "all") {
      result = result.filter(
        (v) => v.categories?.cat_name === categoryFilter,
      );
    }

    setFilteredVideos(result);
  }

  async function handleDelete(id: number) {
    if (!confirm("Are you sure you want to delete this video?"))
      return;
    try {
      const { error: delError } = await supabase
        .from("public_videos")
        .delete()
        .eq("video_id", id);

      if (delError) throw delError;
      setSuccess("Video removed successfully");
      fetchVideos();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  }

  if (loading)
    return (
      <LoadingSpinner
        fullScreen
        text="Syncing your assets..."
      />
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8 text-left">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="Mentor Video Library"
          description="Manage your free learning resources for the community"
          icon={Clapperboard}
          action={
            <Button
              onClick={() => {
                setEditingVideo(null);
                setShowModal(true);
              }}
              variant="primary"
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add New Asset
            </Button>
          }
        />

        <AnimatePresence>
          {success && (
            <Alert
              variant="success"
              onClose={() => setSuccess("")}
            >
              {success}
            </Alert>
          )}
          {error && (
            <Alert variant="error" onClose={() => setError("")}>
              {error}
            </Alert>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="My Assets"
            value={videos.length}
            icon={Video}
            color="primary"
          />
          <StatCard
            title="Live on Library"
            value={
              videos.filter((v) => v.status === "published")
                .length
            }
            icon={Globe}
            color="success"
          />
          <StatCard
            title="Saved Drafts"
            value={
              videos.filter((v) => v.status === "draft").length
            }
            icon={Lock}
            color="warning"
          />
        </div>

        <Card>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
            <Input
              icon={Search}
              placeholder="Search your videos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-3 bg-background border-2 border-border rounded-xl outline-none text-sm focus:border-primary transition-all appearance-none font-semibold"
            >
              <option value="all">All Visibility</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
            <div className="flex items-center gap-2 bg-background border-2 border-border px-3 rounded-xl">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value)
                }
                className="w-full bg-transparent py-3 text-sm outline-none capitalize appearance-none font-semibold"
              >
                <option value="all">All Categories</option>
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVideos.length > 0 ? (
            filteredVideos.map((vid) => (
              <PublicVideoCard
                key={vid.video_id}
                video={vid}
                onEdit={(v) => {
                  setEditingVideo(v);
                  setShowModal(true);
                }}
                onDelete={handleDelete}
                onPlay={(v) => setPlayingVideo(v)}
              />
            ))
          ) : (
            <div className="col-span-full w-full py-10">
              <Card className="w-full border-dashed border-2 p-12 bg-slate-50/50 flex flex-col items-center justify-center rounded-[2rem]">
                <p className="text-muted-foreground font-medium uppercase tracking-widest text-xs">
                  You haven't uploaded any public videos yet.
                </p>
                <Button
                  variant="ghost"
                  className="mt-4 text-primary font-semibold hover:no-underline hover:opacity-80"
                  onClick={() => setShowModal(true)}
                >
                  Create your first asset now
                </Button>
              </Card>
            </div>
          )}
        </div>

        <AnimatePresence>
          {showModal && (
            <PublicVideoModal
              onClose={() => {
                setShowModal(false);
                setEditingVideo(null);
              }}
              onSuccess={() => {
                fetchVideos();
                setSuccess(
                  editingVideo
                    ? "Asset updated!"
                    : "Asset published!",
                );
                setTimeout(() => setSuccess(""), 3000);
              }}
              editData={editingVideo}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {playingVideo && (
            <PublicVideoPlayer
              video={playingVideo}
              onClose={() => setPlayingVideo(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}