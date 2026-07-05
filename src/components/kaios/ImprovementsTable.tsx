import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useKaios, type KaizenItem } from "@/contexts/KaiosContext";
import { useGuestProfile } from "@/contexts/GuestProfileContext";
import { cn, formatJpy } from "@/lib/utils";

const daysSince = (iso: string) =>
  Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24)));

function priorityOf(score: number): { label: string; className: string } {
  if (score >= 85) return { label: "最優先", className: "bg-destructive text-destructive-foreground" };
  if (score >= 60) return { label: "優先", className: "bg-amber-500 text-white" };
  return { label: "通常", className: "bg-muted text-muted-foreground" };
}

const STAGE_CLASS: Record<string, string> = {
  "提案中": "bg-blue-100 text-blue-700",
  "実行予定": "bg-amber-100 text-amber-700",
  "実行済み": "bg-emerald-100 text-emerald-700",
};

type SortKey = "createdAt" | "days" | "score";

interface Props {
  items: KaizenItem[];
  onRowClick?: (item: KaizenItem) => void;
}

export const ImprovementsTable = ({ items, onRowClick }: Props) => {
  const { getPersonById, evalAxes } = useKaios();
  const { toggleLike, getLikeInfo } = useGuestProfile();
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDesc, setSortDesc] = useState(true);

  const sorted = useMemo(() => {
    const withDerived = items.map(item => ({
      item,
      days: daysSince(item.createdAt),
    }));
    withDerived.sort((a, b) => {
      let diff = 0;
      if (sortKey === "createdAt") diff = new Date(a.item.createdAt).getTime() - new Date(b.item.createdAt).getTime();
      if (sortKey === "days") diff = a.days - b.days;
      if (sortKey === "score") diff = a.item.impactScore - b.item.impactScore;
      return sortDesc ? -diff : diff;
    });
    return withDerived;
  }, [items, sortKey, sortDesc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDesc(d => !d);
    else { setSortKey(key); setSortDesc(true); }
  };

  const SortHeader = ({ label, sortKeyName }: { label: string; sortKeyName?: SortKey }) => (
    <th
      className={cn("px-3 py-2 text-left font-medium text-muted-foreground whitespace-nowrap", sortKeyName && "cursor-pointer select-none")}
      onClick={sortKeyName ? () => toggleSort(sortKeyName) : undefined}
    >
      <span className="inline-flex items-center gap-0.5">
        {label}
        {sortKeyName && (sortKey === sortKeyName
          ? (sortDesc ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />)
          : <ChevronDown className="w-3 h-3 opacity-30" />)}
      </span>
    </th>
  );

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-10">該当する改善案がありません</p>;
  }

  return (
    <div className="overflow-x-auto -mx-2">
      <table className="w-full text-sm border-collapse min-w-[900px]">
        <thead>
          <tr className="border-b border-border">
            <th className="px-3 py-2 w-8" />
            <SortHeader label="提出日" sortKeyName="createdAt" />
            <th className="px-3 py-2 text-left font-medium text-muted-foreground">改善タイトル</th>
            <th className="px-3 py-2 text-left font-medium text-muted-foreground">提出者</th>
            <SortHeader label="滞留日数" sortKeyName="days" />
            <SortHeader label="スコア" sortKeyName="score" />
            <th className="px-3 py-2 text-left font-medium text-muted-foreground">優先度</th>
            <th className="px-3 py-2 text-left font-medium text-muted-foreground">インパクト種別</th>
            <th className="px-3 py-2 text-left font-medium text-muted-foreground">期待効果</th>
            <th className="px-3 py-2 text-left font-medium text-muted-foreground">実行段階</th>
            <th className="px-3 py-2 text-left font-medium text-muted-foreground">関係部署</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map(({ item, days }) => {
            const author = getPersonById(item.authorId);
            const likeInfo = getLikeInfo(item.id);
            const priority = priorityOf(item.impactScore);
            const topAxes = [...(item.perAxisScores || [])]
              .sort((a, b) => b.score - a.score)
              .slice(0, 2)
              .map(s => evalAxes.find(a => a.key === s.key)?.name)
              .filter(Boolean) as string[];
            return (
              <tr
                key={item.id}
                className="border-b border-border/60 hover:bg-muted/40 transition-colors cursor-pointer"
                onClick={() => onRowClick?.(item)}
              >
                <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => toggleLike(item.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Heart className={cn("w-4 h-4", likeInfo.likedByMe && "fill-destructive text-destructive")} />
                  </button>
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{item.createdAt}</td>
                <td className="px-3 py-2 font-medium text-foreground max-w-[220px] truncate">{item.title}</td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center shrink-0">
                      {author?.avatarInitial || "?"}
                    </span>
                    {author?.name || item.authorNameSnapshot}
                  </span>
                </td>
                <td className="px-3 py-2 whitespace-nowrap">{days}日</td>
                <td className="px-3 py-2 font-bold text-foreground">{item.impactScore}</td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <Badge className={cn("text-xs", priority.className)}>{priority.label}</Badge>
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <div className="flex gap-1">
                    {topAxes.map(name => (
                      <Badge key={name} variant="secondary" className="text-xs">{name}</Badge>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2 whitespace-nowrap">{formatJpy(item.estimatedAnnualImpact)}</td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <Badge className={cn("text-xs", STAGE_CLASS[item.executionStage])}>{item.executionStage}</Badge>
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{item.department}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
