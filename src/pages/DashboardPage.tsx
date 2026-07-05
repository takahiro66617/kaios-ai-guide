import { useMemo, useState } from "react";
import { LayoutDashboard, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useKaios } from "@/contexts/KaiosContext";
import { useAuth } from "@/contexts/AuthContext";
import { PersonImpactSummary } from "@/components/kaios/PersonImpactSummary";
import { RankingCard } from "@/components/kaios/RankingCard";
import { ImprovementsTable } from "@/components/kaios/ImprovementsTable";
import { cn } from "@/lib/utils";

type ScopeTab = "mine" | "team" | "all";

const TABS: { key: ScopeTab; label: string }[] = [
  { key: "mine", label: "マイ改善" },
  { key: "team", label: "チーム改善" },
  { key: "all", label: "全体改善" },
];

const DashboardPage = () => {
  const { kaizenItems, people } = useKaios();
  const { user } = useAuth();
  const [tab, setTab] = useState<ScopeTab>("mine");

  const mePerson = useMemo(
    () => (user ? people.find(p => p.userId === user.id) || null : null),
    [user, people]
  );

  const approvedItems = useMemo(
    () => kaizenItems.filter(k => k.status !== "下書き"),
    [kaizenItems]
  );

  const scopedItems = useMemo(() => {
    switch (tab) {
      case "mine":
        return approvedItems.filter(k => k.authorId === mePerson?.id);
      case "team":
        return approvedItems.filter(k => k.department === mePerson?.department);
      default:
        return approvedItems;
    }
  }, [tab, approvedItems, mePerson]);

  return (
    <main className="flex-1 bg-kaios-surface overflow-auto">
      <div className="p-4 sm:p-6 max-w-[1200px] mx-auto space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <LayoutDashboard className="w-6 h-6 text-primary" />
            ダッシュボード
          </h1>
          <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40">
            {TABS.map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  "px-3 py-1.5 text-sm rounded-md transition-colors",
                  tab === t.key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <PersonImpactSummary person={tab === "mine" ? mePerson || undefined : undefined} items={scopedItems} />

        <RankingCard items={scopedItems} />

        <Card>
          <CardContent className="p-4">
            <p className="text-sm font-bold text-foreground mb-3">改善一覧</p>
            <ImprovementsTable items={scopedItems} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <p className="text-sm font-bold text-foreground flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-primary" />
              AIレビュー
            </p>
            <p className="text-sm text-muted-foreground">近日公開予定です。</p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
};

export default DashboardPage;
