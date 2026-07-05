import { useMemo, useState } from "react";
import { UserCog, Lock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useKaios } from "@/contexts/KaiosContext";

const ProfileEditPage = () => {
  const { user, profile: authProfile, isAdmin, isManager } = useAuth();
  const { people } = useKaios();

  const mePerson = useMemo(
    () => (user ? people.find(p => p.userId === user.id) || null : null),
    [user, people]
  );

  const [displayName, setDisplayName] = useState(authProfile?.display_name || "");
  const [role, setRole] = useState(mePerson?.role || "");
  const [department] = useState(mePerson?.department || "");
  const [bio, setBio] = useState("");

  const accountLabel = isAdmin ? "管理者（Admin）" : isManager ? "マネージャー（Manager）" : "一般社員（Employee）";

  return (
    <main className="flex-1 bg-kaios-surface overflow-auto">
      <div className="p-4 sm:p-6 max-w-[900px] mx-auto space-y-4">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <UserCog className="w-6 h-6 text-primary" />
          プロフィール編集
        </h1>

        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          現在、氏名・チーム・役職などの変更は管理者のみが行える設定になっています。変更をご希望の場合は管理者にご依頼ください（自己編集の保存は準備中です）。
        </div>

        <Card>
          <CardContent className="p-4 sm:p-6 space-y-4">
            <div>
              <Label>アカウント権限</Label>
              <Input value={accountLabel} disabled className="mt-1" />
            </div>
            <div>
              <Label>表示名（氏名）</Label>
              <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} disabled className="mt-1" />
            </div>
            <div>
              <Label>ログインID</Label>
              <Input value={authProfile?.username || ""} disabled className="mt-1" />
            </div>
            <div>
              <Label>新しいパスワード</Label>
              <Input type="password" placeholder="変更しない場合は空欄のまま" disabled className="mt-1" />
            </div>
            <div>
              <Label>チーム（所属・部門）</Label>
              <Input value={department} disabled className="mt-1" />
            </div>
            <div>
              <Label>役職</Label>
              <Input value={role} onChange={(e) => setRole(e.target.value)} disabled className="mt-1" />
            </div>
            <div>
              <Label>紹介文</Label>
              <Textarea value={bio} onChange={(e) => setBio(e.target.value)} disabled rows={4} placeholder="準備中の項目です" className="mt-1" />
            </div>
            <div className="flex justify-end">
              <Button disabled>保存する（準備中）</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
};

export default ProfileEditPage;
