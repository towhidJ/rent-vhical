import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Moon, Sun, Save } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Field } from "@/components/shared/Field";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { FileUpload } from "@/components/shared/FileUpload";
import { useToast } from "@/components/ui/toast";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useList } from "@/hooks/useCrud";
import { humanize, initials } from "@/lib/utils";
import type { Profile, UserRole } from "@/types/db";

const ROLES: UserRole[] = ["super_admin", "manager", "accountant"];

export function SettingsPage() {
  const { profile, hasRole } = useAuth();
  const { theme, toggle } = useTheme();
  const { toast } = useToast();
  const qc = useQueryClient();
  const isAdmin = hasRole("super_admin");

  const [fullName, setFullName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: users = [] } = useList<Profile>("profiles", { orderBy: "created_at", ascending: true });

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setAvatar(profile.avatar_url);
    }
  }, [profile]);

  async function saveProfile() {
    if (!profile) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName, avatar_url: avatar })
      .eq("id", profile.id);
    setSaving(false);
    if (error) toast({ title: "Save failed", description: error.message, variant: "error" });
    else {
      toast({ title: "Profile updated", variant: "success" });
      qc.invalidateQueries({ queryKey: ["profiles"] });
    }
  }

  async function changeRole(userId: string, role: UserRole) {
    const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
    if (error) toast({ title: "Update failed", description: error.message, variant: "error" });
    else {
      toast({ title: "Role updated", variant: "success" });
      qc.invalidateQueries({ queryKey: ["profiles"] });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Profile, appearance and user management." />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile */}
        <Card>
          <CardHeader><CardTitle>My Profile</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={avatar ?? undefined} />
                <AvatarFallback className="text-lg">{initials(fullName)}</AvatarFallback>
              </Avatar>
              <FileUpload bucket="drivers" value={avatar} onChange={setAvatar} label="Upload avatar" />
            </div>
            <Field label="Full Name">
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </Field>
            <Field label="Email">
              <Input value={profile?.email ?? ""} disabled />
            </Field>
            <Field label="Role">
              <Badge variant="secondary">{humanize(profile?.role)}</Badge>
            </Field>
            <Button onClick={saveProfile} disabled={saving}>
              <Save className="h-4 w-4" /> Save changes
            </Button>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card>
          <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="flex items-center gap-3">
                {theme === "dark" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                <div>
                  <p className="text-sm font-medium">Dark Mode</p>
                  <p className="text-xs text-muted-foreground">Toggle light / dark theme</p>
                </div>
              </div>
              <Switch checked={theme === "dark"} onCheckedChange={toggle} />
            </div>
            <p className="text-xs text-muted-foreground">
              Your theme preference is saved to this browser.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* User management (super admin only) */}
      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>User Management</CardTitle>
            <p className="text-sm text-muted-foreground">
              Create users in Supabase → Authentication. Assign roles here.
            </p>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={u.avatar_url ?? undefined} />
                            <AvatarFallback>{initials(u.full_name)}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{u.full_name || "—"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                      <TableCell>
                        <Select
                          value={u.role}
                          onValueChange={(v) => changeRole(u.id, v as UserRole)}
                        >
                          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {ROLES.map((r) => (
                              <SelectItem key={r} value={r}>{humanize(r)}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
