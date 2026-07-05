import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Award } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useKaios, type KaizenItem, type Person } from "@/contexts/KaiosContext";
import { useAuth } from "@/contexts/AuthContext";
import { cn, formatJpy } from "@/lib/utils";

type RankMetric = "count" | "score" | "revenue";
type RankScope = "mine" | "all" | "byDept";

const RANK_METRIC_TABS: { key: RankMetric; label: string }[] = [
  { key: "count", label: "提出数" },
  { key: "score", label: "スコア" },
  { key: "revenue", label: "収益インパクト" },
];

const RANK_SCOPE_TABS: { key: RankScope; label: string }[] = [
  { key: "mine", label: "チーム内" },
  { key: "all", label: "全体内" },
  { key: "byDept", label: "チーム別" },
];

interface Props {
  items: KaizenItem[];
}

export const RankingCard = ({ items }: Props) => {
  const { people } = useKaios();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rankMetric, setRankMetric] = useState<RankMetric>("count");
  const [rankScope, setRankScope] = useState<RankScope>("mine");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const mePerson = useMemo(
    () => (user ? people.find(p => p.userId === user.id) || null : null),
    [user, people]
  );

  const dateFilteredItems = useMemo(() => items.filter(k => {
    if (startDate && k.createdAt < startDate) return false;
    if (endDate && k.createdAt > endDate) return false;
    return true;
  }), [items, startDate, endDate]);

  const rankingRows = useMemo(() => {
    const scopedItems = rankScope === "mine" && mePerson
      ? dateFilteredItems.filter(k => k.department === mePerson.department)
      : dateFilteredItems;

    const groupKeyOf = (k: typeof scopedItems[number]) => rankScope === "byDept" ? k.department : k.authorId;

    const map = new Map<string, { count: number; totalScore: number; revenue: number }>();
    scopedItems.forEach(k => {
      const key = groupKeyOf(k);
      const existing = map.get(key) || { count: 0, totalScore: 0, revenue: 0 };
      existing.count++;
      existing.totalScore += k.impactScore;
      existing.revenue += k.estimatedAnnualImpact || 0;
      map.set(key, existing);
    });

    const rows = Array.from(map.entries()).map(([key, data]) => {
      const person = rankScope === "byDept" ? null : people.find(p => p.id === key) || null;
      const label = rankScope === "byDept" ? key : person?.name;
      if (!label) return null;
      const value = rankMetric === "count" ? data.count : rankMetric === "score" ? Math.round(data.totalScore / data.count) : data.revenue;
      return {
        key,
        label,
        avatarInitial: person?.avatarInitial,
        person,
        value,
      };
    }).filter(Boolean) as { key: string; label: string; avatarInitial?: string; person: Person | null; value: number }[];

    return rows.sort((a, b) => b.value - a.value).slice(0, 8);
  }, [dateFilteredItems, people, rankScope, rankMetric, mePerson]);

  const rankingMax = Math.max(1, ...rankingRows.map(r => r.value));

  return (
    <Card>
      <CardHeader className="space-y-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Award className="w-5 h-5 text-primary" />
          ランキング
        </CardTitle>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40">
              {RANK_METRIC_TABS.map(t => (
                <button
                  key={t.key}
                  onClick={() => setRankMetric(t.key)}
                  className={cn(
                    "px-2.5 py-1 text-xs rounded-md transition-colors",
                    rankMetric === t.key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40">
              {RANK_SCOPE_TABS.map(t => (
                <button
                  key={t.key}
                  onClick={() => setRankScope(t.key)}
                  className={cn(
                    "px-2.5 py-1 text-xs rounded-md transition-colors",
                    rankScope === t.key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>期間指定</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs"
            />
            <span>〜</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {rankingRows.length > 0 ? rankingRows.map((r) => (
            <button
              key={r.key}
              onClick={() => r.person && navigate(`/account/${r.person.id}`)}
              disabled={!r.person}
              className="w-full flex items-center gap-3 hover:bg-muted/50 rounded-lg p-1 -m-1 transition-colors text-left disabled:hover:bg-transparent"
            >
              {r.avatarInitial && (
                <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold shrink-0">
                  {r.avatarInitial}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-foreground truncate">{r.label}</span>
                  <span className="text-xs font-bold text-foreground shrink-0 ml-2">
                    {rankMetric === "revenue" ? formatJpy(r.value) : rankMetric === "score" ? `${r.value}pt` : `${r.value}件`}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-foreground rounded-full" style={{ width: `${Math.max(4, (r.value / rankingMax) * 100)}%` }} />
                </div>
              </div>
            </button>
          )) : (
            <p className="text-sm text-muted-foreground text-center py-4">該当するデータがありません</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
