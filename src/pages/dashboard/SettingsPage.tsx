import { useState } from "react";
import { toast } from "sonner";
import { Bell, Lock, Globe, Webhook, KeyRound, Copy, Trash2 } from "lucide-react";
import { DashboardShell } from "../../components/layout/DashboardShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Switch, Button, Input, Label, Separator, Badge, Tabs } from "../../components/ui";
import { useJobs } from "../../lib/jobContext";
import type { ScoringWeights } from "../../lib/store";

export default function SettingsPage() {
  const { weights, setWeights } = useJobs();
  const [localWeights, setLocalWeights] = useState<ScoringWeights>({ ...weights });
  const [tab, setTab] = useState("general");
  const [notifications, setNotifications] = useState({ email: true, weeklyDigest: true, rankingComplete: true, newApplicant: false });
  const [rateLimits, setRateLimits] = useState({ apiCalls: true, uploadThrottle: true });

  const WEIGHT_ROWS: { key: keyof ScoringWeights; label: string }[] = [
    { key: "semantic", label: "Semantic similarity weight" },
    { key: "skill", label: "Skill match weight" },
    { key: "experience", label: "Experience weight" },
    { key: "projects", label: "Project relevance weight" },
    { key: "education", label: "Education weight" },
    { key: "certifications", label: "Certifications weight" },
    { key: "careerGrowth", label: "Career growth weight" },
  ];

  const handleWeightChange = (key: keyof ScoringWeights, value: number) => {
    setLocalWeights((prev) => ({ ...prev, [key]: value }));
  };

  const applyWeights = () => {
    setWeights(localWeights);
    toast.success("Scoring weights updated — rankings recalculated instantly");
  };

  const apiKey = "ah_live_sk_8f21b7c0a9e34d5f8b1c2e9a7d6f3210";

  const copyKey = () => {
    navigator.clipboard.writeText(apiKey);
    toast.success("API key copied to clipboard");
  };

  return (
    <DashboardShell title="Settings" subtitle="Manage your workspace, security, and integrations.">
      <Tabs
        className="mb-6"
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "general", label: "General" },
          { key: "notifications", label: "Notifications" },
          { key: "security", label: "Security & API" },
          { key: "billing", label: "Billing" },
        ]}
      />

      {tab === "general" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Workspace</CardTitle>
              <CardDescription>General information about your organization.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Workspace name</Label>
                <Input defaultValue="Nimbus Technologies" />
              </div>
              <div>
                <Label>Default currency</Label>
                <Input defaultValue="INR (₹)" />
              </div>
              <div>
                <Label>Time zone</Label>
                <Input defaultValue="Asia/Kolkata (GMT+5:30)" />
              </div>
              <Button onClick={() => toast.success("Workspace settings saved")}>Save changes</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ranking Preferences</CardTitle>
              <CardDescription>Fine-tune how the hybrid scoring model weighs each signal.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {WEIGHT_ROWS.map((row) => (
                <div key={row.key}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="text-white/60">{row.label}</span>
                    <span className="font-medium text-white">{localWeights[row.key]}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={localWeights[row.key]}
                    onChange={(e) => handleWeightChange(row.key, Number(e.target.value))}
                    className="h-1.5 w-full accent-violet-500"
                  />
                </div>
              ))}
              <Button variant="secondary" onClick={applyWeights}>
                Apply new weights — Rankings recalculate instantly
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "notifications" && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4 text-violet-300" /> Notification Preferences</CardTitle>
            <CardDescription>Choose what you'd like to be notified about.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {[
              { key: "email", label: "Email notifications", desc: "Receive general product updates via email" },
              { key: "weeklyDigest", label: "Weekly hiring digest", desc: "A summary of your pipeline performance every Monday" },
              { key: "rankingComplete", label: "Ranking complete alerts", desc: "Notify me when the AI finishes ranking a new batch" },
              { key: "newApplicant", label: "New applicant alerts", desc: "Real-time notification for every new resume uploaded" },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">{item.label}</p>
                  <p className="text-xs text-white/40">{item.desc}</p>
                </div>
                <Switch
                  checked={(notifications as any)[item.key]}
                  onChange={(v) => setNotifications((prev) => ({ ...prev, [item.key]: v }))}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === "security" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Lock className="h-4 w-4 text-violet-300" /> Password & Authentication</CardTitle>
              <CardDescription>Keep your account secure.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Current password</Label>
                <Input type="password" placeholder="••••••••" />
              </div>
              <div>
                <Label>New password</Label>
                <Input type="password" placeholder="••••••••" />
              </div>
              <Button onClick={() => toast.success("Password updated successfully")}>Update password</Button>
              <Separator className="my-4" />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">Two-factor authentication</p>
                  <p className="text-xs text-white/40">Add an extra layer of security via OTP</p>
                </div>
                <Switch checked={true} onChange={() => toast.success("2FA settings updated")} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-violet-300" /> API Access</CardTitle>
              <CardDescription>Use this key to call the AetherHire Ranking API programmatically.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 p-3">
                <code className="flex-1 truncate text-xs text-white/60">{apiKey}</code>
                <button onClick={copyKey} className="text-white/40 hover:text-white"><Copy className="h-4 w-4" /></button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">Rate limiting</p>
                  <p className="text-xs text-white/40">Max 120 requests/min per API key</p>
                </div>
                <Switch checked={rateLimits.apiCalls} onChange={(v) => setRateLimits((p) => ({ ...p, apiCalls: v }))} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">Upload throttling</p>
                  <p className="text-xs text-white/40">Prevents abuse on the resume ingestion endpoint</p>
                </div>
                <Switch checked={rateLimits.uploadThrottle} onChange={(v) => setRateLimits((p) => ({ ...p, uploadThrottle: v }))} />
              </div>
              <Badge variant="warning" className="w-full justify-center py-1.5">
                <Webhook className="mr-1 h-3 w-3" /> Webhook endpoint configured
              </Badge>
            </CardContent>
          </Card>

          <Card className="border-red-500/20 lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-300"><Trash2 className="h-4 w-4" /> Danger Zone</CardTitle>
              <CardDescription>Irreversible actions — proceed with caution.</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <p className="text-sm text-white/50">Permanently delete this workspace and all associated data.</p>
              <Button variant="danger" onClick={() => toast.error("This is a demo — deletion disabled")}>Delete workspace</Button>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "billing" && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Globe className="h-4 w-4 text-violet-300" /> Current Plan</CardTitle>
            <CardDescription>You're on the Growth plan, billed monthly.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between rounded-xl bg-white/5 p-5">
              <div>
                <p className="text-lg font-bold text-white">Growth — ₹24,999/mo</p>
                <p className="text-sm text-white/40">Renews on the 1st of every month</p>
              </div>
              <Button variant="secondary" onClick={() => toast("Redirecting to billing portal...")}>Manage billing</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </DashboardShell>
  );
}
