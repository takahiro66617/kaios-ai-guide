import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { useKaios, type KaizenItem, type Person } from "@/contexts/KaiosContext";
import { formatJpy } from "@/lib/utils";

interface Props {
  person?: Person;
  items: KaizenItem[];
}

function rankOf(people: Person[], byId: Map<string, number>, personId: string): number {
  const sorted = [...byId.entries()].sort((a, b) => b[1] - a[1]);
  const idx = sorted.findIndex(([id]) => id === personId);
  return idx === -1 ? sorted.length + 1 : idx + 1;
}

export const PersonImpactSummary = ({ person, items }: Props) => {
  const { getKaizenByPerson, people, evalAxes } = useKaios();

  const personItems = items;
  const bestScore = personItems.length ? Math.max(...personItems.map(i => i.impactScore)) : 0;
  const avgScore = personItems.length ? Math.round(personItems.reduce((s, i) => s + i.impactScore, 0) / personItems.length) : 0;
  const submissionCount = personItems.length;
  const plannedCount = personItems.filter(i => i.executionStage === "実行予定").length;
  const doneCount = personItems.filter(i => i.executionStage === "実行済み").length;

  const doneRevenue = personItems.filter(i => i.executionStage === "実行済み").reduce((s, i) => s + (i.estimatedAnnualImpact || 0), 0);
  const totalRevenue = personItems.reduce((s, i) => s + (i.estimatedAnnualImpact || 0), 0);

  const activeAxes = evalAxes.filter(a => a.isActive);

  const axisAverages = useMemo(() => activeAxes.map(axis => {
    if (personItems.length === 0) return { ...axis, pct: 0 };
    const total = personItems.reduce((sum, item) => {
      const saved = item.perAxisScores?.find(s => s.key === axis.key);
      const score = saved ? saved.score : item.impactScore * (axis.weight / (activeAxes.reduce((w, a) => w + a.weight, 0) || 1));
      return sum + score;
    }, 0);
    const avg = total / personItems.length;
    return { ...axis, pct: Math.max(0, Math.min(100, Math.round((avg / axis.weight) * 100))) };
  }), [activeAxes, personItems]);

  // ランキング（全員の実行済み・トータル収益で比較／個人ビューのみ表示）
  const { doneRank, totalRank } = useMemo(() => {
    if (!person) return { doneRank: null, totalRank: null };
    const doneMap = new Map<string, number>();
    const totalMap = new Map<string, number>();
    people.forEach(p => {
      const pItems = getKaizenByPerson(p.id);
      doneMap.set(p.id, pItems.filter(i => i.executionStage === "実行済み").reduce((s, i) => s + (i.estimatedAnnualImpact || 0), 0));
      totalMap.set(p.id, pItems.reduce((s, i) => s + (i.estimatedAnnualImpact || 0), 0));
    });
    return {
      doneRank: rankOf(people, doneMap, person.id),
      totalRank: rankOf(people, totalMap, person.id),
    };
  }, [people, getKaizenByPerson, person]);

  return (
    <div className="space-y-4">
      {/* サマリー */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <p className="text-xs font-bold text-muted-foreground mb-3">サマリー</p>
          <div className="grid grid-cols-5 gap-2 text-center">
            <div>
              <p className="text-2xl sm:text-3xl font-black text-foreground">{bestScore}</p>
              <p className="text-xs text-muted-foreground mt-1">ベストスコア</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-foreground">{avgScore}</p>
              <p className="text-xs text-muted-foreground mt-1">平均スコア</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-foreground">{submissionCount}</p>
              <p className="text-xs text-muted-foreground mt-1">提出数</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-amber-600">{plannedCount}</p>
              <p className="text-xs text-muted-foreground mt-1">実行予定</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-emerald-600">{doneCount}</p>
              <p className="text-xs text-muted-foreground mt-1">実行済み</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 評価軸タイプ分析 */}
        <Card>
          <CardContent className="p-4 sm:p-6">
            <p className="text-xs font-bold text-muted-foreground mb-3">評価軸タイプ分析</p>
            <div className="space-y-2.5">
              {axisAverages.map(axis => (
                <div key={axis.key} className="flex items-center gap-3">
                  <span className="text-xs text-foreground w-24 shrink-0 truncate">{axis.name}</span>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-foreground rounded-full" style={{ width: `${axis.pct}%` }} />
                  </div>
                </div>
              ))}
              {axisAverages.length === 0 && <p className="text-xs text-muted-foreground">データがありません</p>}
            </div>
          </CardContent>
        </Card>

        {/* 収益インパクト */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-bold text-muted-foreground mb-1">実行済み 年間収益インパクト</p>
              <p className="text-2xl font-black text-primary">{formatJpy(doneRevenue)}</p>
              {doneRank !== null && <p className="text-xs text-muted-foreground mt-0.5">ランキング {doneRank}位</p>}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-bold text-muted-foreground mb-1">トータル改善 年間収益インパクト</p>
              <p className="text-2xl font-black text-primary">{formatJpy(totalRevenue)}</p>
              {totalRank !== null && <p className="text-xs text-muted-foreground mt-0.5">ランキング {totalRank}位</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
