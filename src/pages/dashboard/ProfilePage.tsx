import { useState } from "react";
import { toast } from "sonner";
import { Camera, Briefcase, Mail, Building2, MapPin, Award } from "lucide-react";
import { DashboardShell } from "../../components/layout/DashboardShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Avatar, Input, Label, Button, Badge, Separator } from "../../components/ui";
import { useAuth } from "../../lib/auth";

export default function ProfilePage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [title, setTitle] = useState(user?.title ?? "");
  const [company, setCompany] = useState(user?.company ?? "");

  const badges = ["Top 1% Recruiter", "24 Requisitions Closed", "AI Power User", "Fast Responder"];

  return (
    <DashboardShell title="Profile" subtitle="Manage your personal information and preferences.">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-6 text-center lg:col-span-1">
          <div className="relative mx-auto w-fit">
            <Avatar seed={user?.avatarSeed ?? "user"} name={user?.name ?? "U"} className="h-24 w-24 text-2xl" />
            <button className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#05050a] bg-violet-600 text-white hover:bg-violet-500">
              <Camera className="h-4 w-4" />
            </button>
          </div>
          <h2 className="mt-4 text-lg font-bold text-white">{user?.name}</h2>
          <p className="text-sm text-white/45">{user?.title}</p>
          <Badge variant="info" className="mt-3">{user?.role === "admin" ? "Administrator" : "Recruiter"}</Badge>
          <Separator className="my-5" />
          <div className="space-y-2 text-left text-sm">
            <div className="flex items-center gap-2 text-white/60">
              <Mail className="h-3.5 w-3.5 text-white/30" /> {user?.email}
            </div>
            <div className="flex items-center gap-2 text-white/60">
              <Building2 className="h-3.5 w-3.5 text-white/30" /> {user?.company}
            </div>
            <div className="flex items-center gap-2 text-white/60">
              <MapPin className="h-3.5 w-3.5 text-white/30" /> Bengaluru, India
            </div>
          </div>
          <Separator className="my-5" />
          <div className="space-y-2">
            {badges.map((b) => (
              <div key={b} className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-left text-xs text-white/60">
                <Award className="h-3.5 w-3.5 text-amber-400" /> {b}
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>This information may be visible to your team members.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Full name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label>Job title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <Label>Company</Label>
                <Input value={company} onChange={(e) => setCompany(e.target.value)} />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={user?.email} disabled />
              </div>
              <div className="sm:col-span-2">
                <Button onClick={() => toast.success("Profile updated successfully")}>Save profile</Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Briefcase className="h-4 w-4 text-violet-300" /> Hiring Activity</CardTitle>
              <CardDescription>Your performance across all requisitions.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: "Requisitions", value: "24" },
                { label: "Resumes screened", value: "8.2K" },
                { label: "Avg. time-to-shortlist", value: "1.8 days" },
                { label: "Offers extended", value: "62" },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-white/5 p-4 text-center">
                  <p className="text-xl font-bold text-white">{s.value}</p>
                  <p className="mt-1 text-xs text-white/40">{s.label}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
