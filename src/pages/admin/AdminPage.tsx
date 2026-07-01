import { useState } from "react";
import { toast } from "sonner";
import { Users, Activity, ScrollText, Cpu, MoreVertical, ShieldAlert, ShieldCheck, Ban } from "lucide-react";
import { DashboardShell } from "../../components/layout/DashboardShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Tabs, Avatar } from "../../components/ui";
import { ApplicationTrendChart, ScoreBarChart } from "../../components/charts/Charts";
import { useJobs } from "../../lib/jobContext";

const STATUS_VARIANT: Record<string, any> = { Active: "success", Invited: "warning", Suspended: "danger" };

const USAGE_TREND = [
  { day: "Mon", applications: 1240, ranked: 1180 },
  { day: "Tue", applications: 1580, ranked: 1490 },
  { day: "Wed", applications: 2010, ranked: 1940 },
  { day: "Thu", applications: 1870, ranked: 1800 },
  { day: "Fri", applications: 2450, ranked: 2360 },
  { day: "Sat", applications: 980, ranked: 940 },
  { day: "Sun", applications: 720, ranked: 690 },
];

const MODEL_USAGE = [
  { name: "Embeddings", score: 48210 },
  { name: "Resume Parse", score: 31890 },
  { name: "LLM Explain", score: 22040 },
  { name: "Skill Extract", score: 27650 },
  { name: "Rank Compute", score: 19870 },
];

export default function AdminPage() {
  const { jobs, logs, adminUsers } = useJobs();
  const [tab, setTab] = useState("users");

  return (
    <DashboardShell title="Admin Panel" subtitle="Manage users, monitor AI usage, and review system logs.">
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { icon: Users, label: "Total users", value: "128" },
          { icon: Activity, label: "Active requisitions", value: `${jobs.length}` },
          { icon: Cpu, label: "AI calls (30d)", value: "149.6K" },
          { icon: ShieldCheck, label: "Uptime", value: "99.98%" },
        ].map((s) => (
          <Card key={s.label} className="p-5">
            <s.icon className="mb-3 h-5 w-5 text-violet-300" />
            <p className="text-2xl font-bold text-white">{s.value}</p>
            <p className="mt-1 text-xs text-white/40">{s.label}</p>
          </Card>
        ))}
      </div>

      <Tabs
        className="mb-6"
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "users", label: "User Management", icon: <Users className="h-3.5 w-3.5" /> },
          { key: "analytics", label: "Platform Analytics", icon: <Activity className="h-3.5 w-3.5" /> },
          { key: "logs", label: "System Logs", icon: <ScrollText className="h-3.5 w-3.5" /> },
          { key: "ai", label: "AI Usage", icon: <Cpu className="h-3.5 w-3.5" /> },
        ]}
      />

      {tab === "users" && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-white/35">
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Jobs Owned</th>
                  <th className="px-5 py-3">Last Active</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {adminUsers.map((u) => (
                  <tr key={u.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar seed={u.name} name={u.name} className="h-8 w-8 text-xs" />
                        <div>
                          <p className="text-sm font-medium text-white">{u.name}</p>
                          <p className="text-xs text-white/40">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-white/60">{u.role}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={STATUS_VARIANT[u.status]}>{u.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-white/60">{u.jobs}</td>
                    <td className="px-5 py-3.5 text-white/40">{u.lastActive}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => toast.success(`Role permissions updated for ${u.name}`)}
                          className="rounded-lg p-1.5 text-white/30 hover:bg-white/5 hover:text-emerald-300"
                          title="Promote / manage roles"
                        >
                          <ShieldAlert className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => toast.error(`${u.name} suspended`)}
                          className="rounded-lg p-1.5 text-white/30 hover:bg-white/5 hover:text-red-300"
                          title="Suspend user"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                        <button className="rounded-lg p-1.5 text-white/30 hover:bg-white/5 hover:text-white">
                          <MoreVertical className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "analytics" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <CardHeader className="p-0 pb-4">
              <CardTitle>Platform-wide Application Volume</CardTitle>
              <CardDescription>Across all requisitions and organizations</CardDescription>
            </CardHeader>
            <ApplicationTrendChart data={USAGE_TREND} />
          </Card>
          <Card className="p-6">
            <CardHeader className="p-0 pb-4">
              <CardTitle>Requisition Breakdown</CardTitle>
              <CardDescription>Status across active jobs</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-0">
              {jobs.map((j) => (
                <div key={j.id} className="flex items-center justify-between rounded-xl bg-white/5 p-4">
                  <div>
                    <p className="text-sm font-medium text-white">{j.title}</p>
                    <p className="text-xs text-white/40">{j.candidateCount} candidates · {j.company}</p>
                  </div>
                  <Badge variant={j.status === "ranked" ? "success" : j.status === "processing" ? "info" : "default"}>{j.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "logs" && (
        <Card className="p-6">
          <CardHeader className="p-0 pb-4">
            <CardTitle className="flex items-center gap-2"><ScrollText className="h-4 w-4 text-violet-300" /> System Activity Logs</CardTitle>
            <CardDescription>Immutable audit trail of platform actions</CardDescription>
          </CardHeader>
          <div className="space-y-3">
            {logs.map((log) => (
              <div key={log.id} className="flex items-center justify-between rounded-xl bg-white/5 p-4">
                <div className="flex items-center gap-3">
                  <Avatar seed={log.actor} name={log.actor} className="h-8 w-8 text-xs" />
                  <div>
                    <p className="text-sm text-white/80">
                      <span className="font-medium text-white">{log.actor}</span> {log.action} <span className="text-white/50">{log.target}</span>
                    </p>
                    <p className="text-xs text-white/30">{new Date(log.timestamp).toLocaleString()}</p>
                  </div>
                </div>
                <Badge>{log.type}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "ai" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <CardHeader className="p-0 pb-4">
              <CardTitle>Model Call Volume (30 days)</CardTitle>
              <CardDescription>Breakdown by AI pipeline stage</CardDescription>
            </CardHeader>
            <ScoreBarChart data={MODEL_USAGE} />
          </Card>
          <Card className="p-6">
            <CardHeader className="p-0 pb-4">
              <CardTitle>Infrastructure Health</CardTitle>
              <CardDescription>Live status of the AI serving layer</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-0">
              {[
                { name: "Sentence-Transformers Embedding Service", status: "Operational", latency: "38ms p50" },
                { name: "FAISS Vector Index", status: "Operational", latency: "4ms lookup" },
                { name: "LLM Explanation Service (Gemini/OpenAI)", status: "Operational", latency: "620ms p50" },
                { name: "PostgreSQL Primary", status: "Operational", latency: "2ms query" },
                { name: "Redis Cache", status: "Operational", latency: "0.6ms hit" },
              ].map((s) => (
                <div key={s.name} className="flex items-center justify-between rounded-xl bg-white/5 p-4">
                  <div>
                    <p className="text-sm font-medium text-white">{s.name}</p>
                    <p className="text-xs text-white/40">{s.latency}</p>
                  </div>
                  <Badge variant="success">{s.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
