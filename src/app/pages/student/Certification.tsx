import { useState, useEffect } from "react";
import { Award, Download, Share2, Calendar, CheckCircle2, Trophy } from "lucide-react";
import { Button } from "../../components/Button";
import { apiCall } from "/src/utils/supabase-client";
import { PageHeader } from "../../components/ui/PageHeader";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { motion } from "motion/react";

export default function Certification() {
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCertificates();
  }, []);

  async function loadCertificates() {
    try {
      setLoading(true);
      // TODO: Implement certificate fetching from API
      // const response = await apiCall('/certificates');
      // setCertificates(response.certificates || []);
      setCertificates([]);
    } catch (error) {
      console.error("Error loading certificates:", error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading certificates..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="My Certificates"
          description="View and download your earned certificates"
          icon={Award}
        />

        {/* Certificates Grid */}
        {certificates.length === 0 ? (
          <Card>
            <div className="text-center py-20">
              <div className="relative inline-block mb-6">
                <Trophy className="w-24 h-24 text-muted-foreground opacity-30" />
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
                  <Award className="w-5 h-5 text-secondary-foreground" />
                </div>
              </div>
              <h3 className="text-2xl font-semibold mb-3">No Certificates Yet</h3>
              <p className="text-muted-foreground mb-8 text-lg max-w-md mx-auto">
                Complete courses and pass assessments to earn your first
                certificate and showcase your achievements!
              </p>
              <Button
                variant="primary"
                size="lg"
                onClick={() => (window.location.href = "/student/mycourse")}
              >
                View My Courses
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.map((cert, idx) => (
              <motion.div
                key={cert.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card hover={true} className="overflow-hidden">
                  {/* Certificate Preview */}
                  <div className="h-48 bg-gradient-to-br from-secondary via-secondary/80 to-primary p-6 flex flex-col items-center justify-center text-center relative">
                    <Award className="w-16 h-16 mb-3 text-white" />
                    <h3 className="text-lg font-semibold text-white mb-1">
                      Certificate of Completion
                    </h3>
                    <p className="text-sm text-white/80">{cert.courseName}</p>
                    <div className="absolute top-4 right-4">
                      <CheckCircle2 className="w-6 h-6 text-white" />
                    </div>
                  </div>

                  {/* Certificate Info */}
                  <div className="p-6">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                      <Calendar className="w-4 h-4" />
                      <span>
                        Earned on{" "}
                        {new Date(cert.earnedDate).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <Button variant="primary" size="sm" className="flex-1">
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                      <Button variant="outline" size="sm">
                        <Share2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* Certificate Info Section */}
        <Card title="About Your Certificates" icon={CheckCircle2}>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4 text-primary" />
              </div>
              <p className="text-muted-foreground">
                All certificates are digitally verified and can be shared on
                LinkedIn, resumes, and professional profiles.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4 text-primary" />
              </div>
              <p className="text-muted-foreground">
                Certificates are awarded upon successful completion of course
                assessments with a passing grade of 70% or higher.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4 text-primary" />
              </div>
              <p className="text-muted-foreground">
                Each certificate includes a unique verification code and can be
                downloaded as a high-quality PDF.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4 text-primary" />
              </div>
              <p className="text-muted-foreground">
                Employers can verify your certificate authenticity through our
                secure verification portal.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
