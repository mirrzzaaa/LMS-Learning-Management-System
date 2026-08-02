import { useState, useEffect } from "react";
import {
  Brain,
  User,
  Calendar,
  MessageSquare,
  Activity,
} from "lucide-react";
import { apiCall } from "/src/utils/supabase-client";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import { Card } from "../../components/ui/Card";
import {
  Table,
  TableRow,
  TableCell,
} from "../../components/ui/Table";
import { Badge } from "../../components/ui/Badge";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";

interface AISession {
  id: string;
  user_id: string;
  course_id: string;
  question: string;
  response: string;
  created_at: string;
}

export default function AISystemLogs() {
  const [sessions, setSessions] = useState<AISession[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<
    "all" | "today" | "week"
  >("all");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSessions();
  }, []);

  async function fetchSessions() {
    try {
      setLoading(true);
      setError("");
      const response = await apiCall("/admin/ai-sessions");
      setSessions(response.sessions || []);
    } catch (error: any) {
      console.error("Error fetching AI sessions:", error);
      setError("Failed to load AI sessions");
    } finally {
      setLoading(false);
    }
  }

  const filteredSessions = sessions.filter((session) => {
    const sessionDate = new Date(session.created_at);
    const now = new Date();

    if (filter === "today") {
      return sessionDate.toDateString() === now.toDateString();
    } else if (filter === "week") {
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      return sessionDate >= weekAgo;
    }

    return true;
  });

  const stats = {
    total: sessions.length,
    today: sessions.filter(
      (s) =>
        new Date(s.created_at).toDateString() ===
        new Date().toDateString(),
    ).length,
    week: sessions.filter((s) => {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return new Date(s.created_at) >= weekAgo;
    }).length,
  };

  if (loading) {
    return (
      <LoadingSpinner
        fullScreen
        text="Loading AI system logs..."
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="AI System Logs"
          description="Monitor AI assistant usage and interactions"
          icon={MessageSquare}
        />

        {/* Error Message */}
        {error && <Alert variant="error">{error}</Alert>}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total Sessions"
            value={stats.total}
            icon={Brain}
            color="primary"
          />
          <StatCard
            title="Today"
            value={stats.today}
            icon={Calendar}
            color="secondary"
          />
          <StatCard
            title="This Week"
            value={stats.week}
            icon={Activity}
            color="success"
          />
        </div>

        {/* Filter */}
        <Card>
          <div className="flex gap-3">
            <button
              onClick={() => setFilter("all")}
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                filter === "all"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => setFilter("today")}
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                filter === "today"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setFilter("week")}
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                filter === "week"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              This Week
            </button>
          </div>
        </Card>

        {/* AI Sessions Table */}
        <Card title="AI Interaction Logs">
          {filteredSessions.length === 0 ? (
            <div className="text-center py-12">
              <Brain className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-xl font-bold mb-2">
                No AI Sessions Found
              </h3>
              <p className="text-muted-foreground">
                {filter !== "all"
                  ? "No sessions in this time period"
                  : "AI interactions will appear here"}
              </p>
            </div>
          ) : (
            <Table
              headers={[
                "Session ID",
                "User",
                "Question",
                "Response",
                "Date",
              ]}
            >
              {filteredSessions.map((session) => (
                <TableRow key={session.id}>
                  <TableCell>
                    <code className="text-xs font-mono bg-muted px-2 py-1 rounded">
                      {session.id.substring(0, 8)}...
                    </code>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      <code className="text-xs">
                        {session.user_id.substring(0, 8)}...
                      </code>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm line-clamp-2 max-w-xs">
                      {session.question}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-muted-foreground line-clamp-2 max-w-xs">
                      {session.response}
                    </p>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground">
                      {new Date(
                        session.created_at,
                      ).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}