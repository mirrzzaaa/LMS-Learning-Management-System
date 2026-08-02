import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { supabase } from "/src/utils/supabase-client";
import {
  ChevronLeft,
  PlayCircle,
  FileText,
  CheckCircle2,
  Clock,
  BookOpen,
  ArrowRight,
  Sparkles,
  User as UserIcon,
  Globe,
  X,
  Target,
  Lock,
  Instagram,
  Linkedin,
} from "lucide-react";
import { Button } from "../../components/Button";
import { formatRupiah } from "/src/utils/formatPrice";
import { motion, AnimatePresence } from "motion/react";
import { CourseReviewList } from "../../components/review/CourseReviewList";
import { Badge } from "../../components/ui/Badge";

export default function CourseSummary() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<any>(null);
  const [chapters, setChapters] = useState<any[]>([]);
  const [mentorCourses, setMentorCourses] = useState<any[]>([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [showMentorDetail, setShowMentorDetail] =
    useState(false);

  useEffect(() => {
    if (courseId) {
      fetchCourseData();
      checkEnrollment();
    }
  }, [courseId]);

  async function fetchCourseData() {
    try {
      setLoading(true);
      const { data: courseData, error: cError } = await supabase
        .from("courses")
        .select(
          `
          *,
          categories(cat_name),
          mentor:mentor_id (
            user_id,
            name,
            mentor_profiles (
              avatar_url, expert_label, headline, bio, skills, instagram_username, linkedin_url
            )
          )
        `,
        )
        .eq("course_id", Number(courseId))
        .single();

      if (cError) throw cError;
      setCourse(courseData);

      // FIX 1: Exclude current course from mentor's other courses
      const { data: otherCourses } = await supabase
        .from("courses")
        .select(
          "course_id, title, image_url, categories(cat_name)",
        )
        .eq("mentor_id", courseData.mentor_id)
        .eq("status", "published")
        .neq("course_id", Number(courseId)) // <-- exclude current course
        .limit(4);
      setMentorCourses(otherCourses || []);

      const { data: subData, error: sError } = await supabase
        .from("sub_modules")
        .select(`*, lessons (*), assessments (*)`)
        .eq("course_id", Number(courseId))
        .order("order_index", { ascending: true });

      if (sError) throw sError;
      setChapters(subData || []);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  }

  async function checkEnrollment() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("user_course_progress")
      .select("*")
      .eq("user_id", user.id)
      .eq("course_id", Number(courseId))
      .maybeSingle();
    if (data) setIsEnrolled(true);
  }

  async function handleJoinAction() {
    try {
      setJoining(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setShowLoginDialog(true);
        return;
      }
      if (isEnrolled)
        return navigate(`/student/course/${courseId}`);
      const { error } = await supabase
        .from("user_course_progress")
        .insert([
          {
            user_id: user.id,
            course_id: Number(courseId),
            is_completed: false,
          },
        ]);
      if (error) throw error;
      setIsEnrolled(true);
      navigate(`/student/course/${courseId}`);
    } catch (err: any) {
      alert("Error joining course: " + err.message);
    } finally {
      setJoining(false);
    }
  }

  if (loading)
    return (
      <div className="min-h-screen bg-background flex items-center justify-center font-medium">
        Loading....
      </div>
    );

  const getExternalLink = (url: string) => {
    if (!url) return "#";
    return url.startsWith("http") ? url : `https://${url}`;
  };

  const mentorData = course?.mentor;
  const mentorProfile = mentorData?.mentor_profiles;

  // FIX 2: Safe skills array — handles null / undefined
  const mentorSkills: string[] = Array.isArray(
    mentorProfile?.skills,
  )
    ? mentorProfile.skills
    : [];

  // FIX 3: Avatar fallback helper
  const avatarUrl = mentorProfile?.avatar_url?.trim() || "";

  // FIX 4: Social links only shown when non-empty
  const hasLinkedin =
    mentorProfile?.linkedin_url &&
    mentorProfile.linkedin_url.trim() !== "";
  const hasInstagram =
    !!mentorProfile?.instagram_username?.trim();

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      {/* HERO SECTION */}
      <div className="relative h-[60vh] min-h-[500px] w-full overflow-hidden">
        <img
          src={course?.image_url}
          className="w-full h-full object-cover"
          alt=""
        />
        <div className="absolute inset-0 bg-black/40" />
        <div className="absolute top-8 left-8 z-20">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-white bg-black/20 backdrop-blur-md border border-white/20 px-6 py-3 rounded-2xl hover:bg-black/40 font-semibold text-xs tracking-wider"
          >
            <ChevronLeft size={16} /> Back
          </button>
        </div>
      </div>

      {/* FLOATING BOX */}
      <div className="max-w-[1400px] mx-auto px-6 -mt-48 relative z-10 text-left">
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          {/* LEFT CONTENT */}
          <div className="xl:col-span-3 space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-[2.5rem] p-10 md:p-14 shadow-2xl border border-slate-100"
            >
              <div className="space-y-8">
                <Badge
                  variant="primary"
                  size="sm"
                  className="font-semibold tracking-wider py-2"
                >
                  {course?.categories?.cat_name}
                </Badge>

                <div className="space-y-6">
                  <h1 className="text-5xl md:text-7xl font-semibold text-slate-900 tracking-tighter leading-[0.85]">
                    {course?.title}
                  </h1>
                  <div
                    className="text-slate-500 text-lg md:text-xl font-medium max-w-4xl leading-relaxed normal-case"
                    dangerouslySetInnerHTML={{
                      __html: course?.description,
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-6 pt-10 border-t border-slate-100">
                  <div className="flex flex-1 items-center gap-6 min-w-[300px]">
                    {/* FIX 5: Avatar with proper fallback */}
                    <div className="w-20 h-20 rounded-full border-4 border-slate-50 shadow-xl overflow-hidden bg-primary shrink-0 flex items-center justify-center">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          className="w-full h-full object-cover"
                          alt={mentorData?.name}
                        />
                      ) : (
                        <span className="text-2xl font-bold text-white">
                          {mentorData?.name
                            ?.charAt(0)
                            ?.toUpperCase() || "M"}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2 flex-1">
                      <h4 className="text-2xl font-semibold text-slate-800 leading-none">
                        {mentorData?.name}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className="!bg-blue-50 !text-blue-600 !border-blue-100 font-semibold text-[9px] px-2 py-0.5">
                          <Globe size={10} className="mr-1" />
                          {mentorProfile?.expert_label ||
                            "AI Expert"}
                        </Badge>
                        {mentorProfile?.headline && (
                          <>
                            <span className="text-slate-400 text-xs font-semibold">
                              •
                            </span>
                            <p className="text-slate-600 text-xs font-semibold line-clamp-1">
                              {mentorProfile.headline}
                            </p>
                          </>
                        )}
                      </div>
                      {mentorProfile?.bio && (
                        <p className="text-slate-500 text-sm leading-relaxed line-clamp-2 max-w-xl">
                          "{mentorProfile.bio}"
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    onClick={() => setShowMentorDetail(true)}
                    variant="ghost"
                    className="group text-primary hover:bg-primary/5 font-regular text-[8px] tracking-wider flex items-center gap-1.5 px-2 h-7"
                  >
                    See Profile
                    <ArrowRight
                      size={10}
                      className="group-hover:translate-x-0.5 transition-transform"
                    />
                  </Button>
                </div>
              </div>
            </motion.div>

            {/* ROADMAP CURRICULUM */}
            <div className="bg-white rounded-[2.5rem] border border-slate-200 p-10 md:p-14 shadow-sm">
              <h2 className="text-3xl font-semibold tracking-tighter flex items-center gap-3 mb-12">
                <BookOpen className="w-8 h-8 text-primary" />{" "}
                Roadmap Curriculum
              </h2>

              <div className="relative space-y-12">
                <div className="absolute left-[19px] top-2 bottom-2 w-0.5 bg-slate-100" />

                {chapters.map((chapter) => (
                  <div
                    key={chapter.sub_id}
                    className="relative pl-12"
                  >
                    <div className="absolute left-0 top-0 w-10 h-10 bg-white border-4 border-primary rounded-full flex items-center justify-center z-10 shadow-sm">
                      <BookOpen className="w-4 h-4 text-primary" />
                    </div>

                    <div className="space-y-6 text-left">
                      <h2 className="text-xl font-semibold tracking-widest text-slate-800">
                        Chapter {chapter.order_index}:{" "}
                        {chapter.sub_title}
                      </h2>

                      <div className="grid gap-3">
                        {[
                          ...(chapter.lessons || []).map(
                            (l: any) => ({
                              ...l,
                              itemType: "lesson",
                            }),
                          ),
                          ...(chapter.assessments || []).map(
                            (a: any) => ({
                              ...a,
                              itemType: "assessment",
                            }),
                          ),
                        ]
                          .sort(
                            (a, b) =>
                              new Date(a.created_at).getTime() -
                              new Date(b.created_at).getTime(),
                          )
                          .map((item: any) => (
                            <div
                              key={
                                item.itemType === "lesson"
                                  ? item.lesson_id
                                  : item.assessment_id
                              }
                              className="group relative flex items-center justify-between p-5 rounded-2xl border-2 border-slate-50 bg-slate-50/30 transition-all hover:border-primary/30 hover:bg-white"
                            >
                              <div className="absolute -left-[37px] w-4 h-4 rounded-full border-2 bg-white border-slate-200 z-20 group-hover:border-primary group-hover:bg-primary/10" />

                              <div className="flex items-center gap-4">
                                <div className="p-3 rounded-xl bg-white text-slate-400 group-hover:text-primary shadow-sm transition-colors">
                                  {item.itemType ===
                                  "assessment" ? (
                                    <Target size={20} />
                                  ) : item.content_type?.toLowerCase() ===
                                    "video" ? (
                                    <PlayCircle size={20} />
                                  ) : (
                                    <FileText size={20} />
                                  )}
                                </div>
                                <div>
                                  <h4 className="font-semibold text-slate-700 group-hover:text-primary transition-colors">
                                    {item.title}
                                  </h4>
                                  <p className="text-[10px] font-semibold tracking-widest text-slate-400">
                                    {item.itemType === "lesson"
                                      ? item.content_type ||
                                        "Lesson"
                                      : item.type ||
                                        "Assessment"}
                                  </p>
                                </div>
                              </div>
                              <Lock className="w-4 h-4 text-slate-200" />
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <CourseReviewList courseId={Number(courseId)} />
          </div>

          {/* RIGHT PRICING */}
          <div className="xl:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-[2.5rem] p-10 shadow-2xl sticky top-8 text-slate-900 border border-slate-100"
            >
              <div className="space-y-8">
                <div className="text-center">
                  <h3 className="text-5xl font-semibold tracking-tighter text-primary whitespace-nowrap">
                    {course?.price === 0
                      ? "FREE"
                      : formatRupiah(course?.price || 0)}
                  </h3>
                </div>
                <div className="space-y-4 py-2 border-y border-slate-50">
                  {[
                    {
                      icon: CheckCircle2,
                      text: "Perpetual Access",
                    },
                    {
                      icon: FileText,
                      text: "Official Certificate",
                    },
                    { icon: Clock, text: "Adaptive Pace" },
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-4 text-[11px] font-semibold tracking-wider text-slate-600"
                    >
                      <item.icon className="w-5 h-5 text-primary" />{" "}
                      {item.text}
                    </div>
                  ))}
                </div>
                <Button
                  onClick={handleJoinAction}
                  disabled={joining}
                  variant="primary"
                  className="w-full py-4 rounded-2xl font-semibold tracking-[0.2em] text-xs flex items-center justify-center gap-3 transition-all shadow-[0_10px_20px_rgba(242,193,46,0.2)] hover:scale-[1.02] text-black"
                >
                  {isEnrolled
                    ? "Resume learning"
                    : "Enroll Now"}
                  {isEnrolled ? (
                    <ArrowRight size={16} />
                  ) : (
                    <Sparkles size={16} />
                  )}
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* MODAL DETAIL MENTOR */}
      <AnimatePresence>
        {showMentorDetail && (
          <motion.div
            className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[110] p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowMentorDetail(false)}
          >
            <motion.div
              className="bg-white p-10 md:p-14 max-w-4xl w-full shadow-2xl relative overflow-y-auto max-h-[90vh] scrollbar-none rounded-[18px]"
              initial={{ scale: 0.9, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 50 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowMentorDetail(false)}
                className="absolute top-8 right-8 p-3 rounded-full bg-slate-50 hover:bg-primary/10 hover:text-primary transition-all z-20"
              >
                <X size={20} />
              </button>

              <div className="flex flex-col items-center space-y-10">
                {/* PROFIL UTAMA */}
                <div className="flex flex-col items-center text-center">
                  {/* FIX 5 (modal): Avatar dengan fallback inisial */}
                  <div className="w-32 h-32 rounded-full border-4 border-primary/20 p-1 mb-6 overflow-hidden bg-primary flex items-center justify-center">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        className="w-full h-full object-cover rounded-full"
                        alt={mentorData?.name}
                      />
                    ) : (
                      <span className="text-5xl font-bold text-white">
                        {mentorData?.name
                          ?.charAt(0)
                          ?.toUpperCase() || "M"}
                      </span>
                    )}
                  </div>

                  <h3 className="text-4xl font-semibold text-slate-900 leading-tight">
                    {mentorData?.name}
                  </h3>
                  {mentorProfile?.headline && (
                    <p className="text-slate-500 font-medium text-lg mt-2">
                      {mentorProfile.headline}
                    </p>
                  )}

                  <div className="flex flex-wrap justify-center gap-3 mt-6">
                    {mentorProfile?.expert_label && (
                      <Badge className="!bg-blue-50 !text-blue-600 !border-blue-100 font-medium text-[11px] px-4 py-1.5 tracking-wide">
                        <Globe size={12} className="mr-2" />
                        {mentorProfile.expert_label}
                      </Badge>
                    )}

                    {/* FIX 4: Social links hanya tampil kalau ada isinya */}
                    {hasLinkedin && (
                      <a
                        href={
                          mentorProfile.linkedin_url?.startsWith(
                            "http",
                          )
                            ? mentorProfile.linkedin_url
                            : `https://${mentorProfile.linkedin_url}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-indigo-50 text-indigo-600 border border-indigo-100 px-4 py-1.5 rounded-full text-[11px] font-medium hover:bg-indigo-100 transition-colors"
                      >
                        <Linkedin size={12} /> linkedin
                      </a>
                    )}
                    {hasInstagram && (
                      <a
                        href={`https://instagram.com/${mentorProfile.instagram_username}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 bg-rose-50 text-rose-600 border border-rose-100 px-4 py-1.5 rounded-full text-[11px] font-medium hover:bg-rose-100 transition-colors"
                      >
                        <Instagram size={12} /> Instagram
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-8 w-full text-left">
                  {/* BIOGRAPHY — hanya tampil kalau ada bio */}
                  {mentorProfile?.bio && (
                    <div className="bg-primary/5 p-8 rounded-[1.5rem] space-y-4 border border-primary/10">
                      <h4 className="text-[11px] font-medium text-primary tracking-[0.1em] flex items-center gap-2">
                        <UserIcon size={14} /> Bio
                      </h4>
                      <p className="text-slate-600 leading-relaxed text-md font-medium">
                        {mentorProfile.bio}
                      </p>
                    </div>
                  )}

                  {/* MASTERY SKILLS — FIX 2: pakai mentorSkills yang sudah safe */}
                  {mentorSkills.length > 0 && (
                    <div className="space-y-4 px-2">
                      <h4 className="text-[11px] font-medium text-slate-400 tracking-[0.1em]">
                        Mastery skills
                      </h4>
                      <div className="flex flex-wrap gap-2.5">
                        {mentorSkills.map((s: string) => (
                          <Badge
                            key={s}
                            className="!bg-white !text-primary !border-primary/20 font-medium px-4 py-1.5 text-[10px] rounded-lg shadow-sm"
                          >
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* LIST COURSE LAIN */}
                <div className="w-full space-y-6 pt-10 border-t border-slate-100">
                  <h4 className="text-[11px] font-medium text-slate-400 tracking-wide text-center">
                    More courses by {mentorData?.name}
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {mentorCourses.length > 0 ? (
                      mentorCourses.map((c) => (
                        <div
                          key={c.course_id}
                          onClick={() => {
                            setShowMentorDetail(false);
                            navigate(
                              `/course-summary/${c.course_id}`,
                            );
                          }}
                          className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50/50 border border-transparent hover:border-primary/20 hover:bg-white cursor-pointer transition-all group shadow-sm hover:shadow-md"
                        >
                          <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                            {c.image_url ? (
                              <img
                                src={c.image_url}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                alt={c.title}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-primary/10">
                                <BookOpen className="w-5 h-5 text-primary/40" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800 line-clamp-1 leading-tight">
                              {c.title}
                            </p>
                            <div className="flex flex-wrap mt-1.5">
                              <span className="text-primary font-medium text-[10px]">
                                {c.categories?.cat_name}
                              </span>
                            </div>
                          </div>
                          <ArrowRight
                            size={14}
                            className="ml-auto text-slate-300 group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0"
                          />
                        </div>
                      ))
                    ) : (
                      <div className="col-span-full py-8 bg-slate-50/50 rounded-2xl text-center border border-dashed border-slate-200">
                        <p className="text-[11px] text-slate-400 font-medium tracking-wide">
                          no other courses available yet
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* POPUP LOGIN / REGISTER */}
      <AnimatePresence>
        {showLoginDialog && (
          <motion.div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[150] p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowLoginDialog(false)}
          >
            <motion.div
              className="bg-white p-10 max-w-lg w-full shadow-2xl border border-slate-100 text-center relative overflow-hidden rounded-[15px]"
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-8">
                <img
                  src="https://nortis.ai/_assets/v11/852507f4fce8f7b13785b6046014a0604ec9cfde.png"
                  alt="Nortis Logo"
                  className="h-20 mx-auto object-contain"
                />
              </div>

              <h3 className="text-3xl font-semibold text-slate-900 tracking-tighter mb-3 leading-none">
                Start Your Journey
              </h3>
              <p className="text-slate-500 mb-10 leading-relaxed normal-case text-sm max-w-[300px] mx-auto">
                Join Nortis AI Academy to access {course?.title}{" "}
                and learn directly from {mentorData?.name}.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <Button
                  variant="outline"
                  className="w-full py-5 rounded-2xl font-semibold text-[10px] tracking-widest text-black shadow-lg shadow-primary/20 hover:scale-[1.02] transition-transform"
                  onClick={() => navigate("/login")}
                >
                  Login
                </Button>
                <Button
                  variant="primary"
                  className="w-full py-5 rounded-2xl font-semibold text-[10px] tracking-widest border-slate-200 hover:bg-slate-100 hover:!text-slate-900 transition-all"
                  onClick={() => navigate("/register")}
                >
                  Register
                </Button>
              </div>

              <button
                onClick={() => setShowLoginDialog(false)}
                className="mt-8 text-[10px] font-semibold tracking-[0.2em] text-slate-800 hover:text-primary transition-colors"
              >
                Maybe Later
              </button>

              <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-secondary/5 rounded-full blur-3xl pointer-events-none" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}