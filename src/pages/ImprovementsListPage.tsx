import { useMemo, useState } from "react";
import { Search, ClipboardList } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useKaios, type KaizenItem } from "@/contexts/KaiosContext";
import { useAuth } from "@/contexts/AuthContext";
import { useGuestProfile } from "@/contexts/GuestProfileContext";
import { ImprovementsTable } from "@/components/kaios/ImprovementsTable";
import { formatJpy, cn } from "@/lib/utils";

type ScopeTab = "mine" | "team" | "all" | "favorite";

const TABS: { key: ScopeTab; label: string }[] = [
  { key: "mine", label: "マイ改善" },
  { key: "team", label: "チーム改善" },
  { key: "all", label: "全体改善" },
  { key: "favorite", label: "お気に入り" },
];

const Field = ({ label, value }: { label: string; value: string }) => (
  !value ? null : (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground whitespace-pre-wrap">{value}</p>
    </div>
  )
);

const ImprovementsListPage = () => {
  const { kaizenItems, people } = useKaios();
  const { user } = useAuth();
  const { getLikeInfo } = useGuestProfile();
  const [tab, setTab] = useState<ScopeTab>("mine");
  const [query, setQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [detailItem, setDetailItem] = useState<KaizenItem | null>(null);

  const mePerson = useMemo(
    () => (user ? people.find(p => p.userId === user.id) || null : null),
    [user, people]
  );

  const approvedItems = useMemo(
    () => kaizenItems.filter(k => k.status !== "下書き"),
    [kaizenItems]
  );

  const scoped = useMemo(() => {
    switch (tab) {
      case "mine":
        return approvedItems.filter(k => k.authorId === mePerson?.id);
      case "team":
        return approvedItems.filter(k => k.department === mePerson?.department);
      case "favorite":
        return approvedItems.filter(k => getLikeInfo(k.id).likedByMe);
      default:
        return approvedItems;
    }
  }, [tab, approvedItems, mePerson, getLikeInfo]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter(item => {
      if (q && !item.title.toLowerCase().includes(q) && !item.problem.toLowerCase().includes(q)) return false;
      if (startDate && item.createdAt < startDate) return false;
      if (endDate && item.createdAt > endDate) return false;
      return true;
    });
  }, [scoped, query, startDate, endDate]);

  return (
    <main className="flex-1 bg-kaios-surface overflow-auto">
      <div className="p-4 sm:p-6 max-w-[1200px] mx-auto space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-primary" />
            改善一覧
          </h1>
        </div>

        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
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
              <span className="text-sm text-muted-foreground">全{filtered.length}件</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="タイトル・課題で検索"
                  className="pl-8"
                />
              </div>
              <span className="text-xs text-muted-foreground">期間指定</span>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-auto" />
              <span className="text-muted-foreground text-xs">〜</span>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-auto" />
            </div>

            <ImprovementsTable items={filtered} onRowClick={setDetailItem} />
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!detailItem} onOpenChange={(o) => !o && setDetailItem(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detailItem?.title}</DialogTitle>
          </DialogHeader>
          {detailItem && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                <Badge variant="outline">{detailItem.category}</Badge>
                <span>{detailItem.department}</span>
                <span>{detailItem.createdAt}</span>
                <Badge variant="secondary">{detailItem.executionStage}</Badge>
              </div>
              <div className="space-y-2">
                <Field label="課題" value={detailItem.problem} />
                <Field label="原因" value={detailItem.cause} />
                <Field label="解決策" value={detailItem.solution} />
                <Field label="効果" value={detailItem.effect} />
              </div>
              <div className="flex items-center justify-between text-sm pt-2 border-t border-border">
                <span className="text-muted-foreground">期待効果</span>
                <span className="font-bold text-primary">{formatJpy(detailItem.estimatedAnnualImpact)}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
};

export default ImprovementsListPage;
