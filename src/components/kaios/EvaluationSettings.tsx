import { useState, useEffect, useCallback } from "react";
import { Save, AlertTriangle, History, Info, Loader2, Lock, ChevronDown, Wand2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useKaios } from "@/contexts/KaiosContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { toast } from "sonner";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// ─── 固定軸の定義（変更不可・全社共通） ───────────────────────────
const FIXED_AXES = [
  {
    key: "essence",
    name: "本質性",
    description: "表面的な現象対応ではなく、重要な問題や原因に触れているか。",
    detail: "・問題設定の明確さ\n・原因仮説の深さ\n・構造的課題への接触",
    points: 20,
  },
  {
    key: "profitability",
    name: "収益寄与性",
    description: "売上増加・コスト削減など、事業価値につながるか。",
    detail: "・期待効果の明確さ\n・影響範囲の大きさ\n・経営価値との関連性",
    points: 20,
  },
  {
    key: "feasibility",
    name: "実現性",
    description: "現実の業務の中で実行可能であるか。",
    detail: "・内容の具体性\n・実施主体の明確さ\n・業務運用への落とし込み",
    points: 20,
  },
] as const;

// ─── 戦略軸の選択肢（7種類） ───────────────────────────────────────
const STRATEGIC_OPTIONS = [
  { key: "strategy_cost",         name: "原価低減",   description: "直接コストの削減・効率化" },
  { key: "strategy_productivity", name: "生産性向上", description: "工数・作業時間の削減" },
  { key: "strategy_quality",      name: "品質向上",   description: "不良率・クレームの低減" },
  { key: "strategy_sales",        name: "売上成長",   description: "顧客獲得・単価向上" },
  { key: "strategy_risk",         name: "リスク低減", description: "事故・コンプラリスクの排除" },
  { key: "strategy_speed",        name: "スピード",   description: "意思決定・実行速度の向上" },
  { key: "strategy_dx",           name: "DX推進",     description: "デジタル化・自動化の推進" },
];

// ─── 文化軸の選択肢（7種類） ───────────────────────────────────────
const CULTURAL_OPTIONS = [
  { key: "culture_safety",       name: "心理的安全性", description: "発言・挑戦しやすい職場風土" },
  { key: "culture_cross",        name: "部門横断",     description: "部署をまたいだ連携・横展開" },
  { key: "culture_ownership",    name: "当事者意識",   description: "個人の主体性・オーナーシップ" },
  { key: "culture_learning",     name: "学習文化",     description: "失敗から学ぶ・知識共有" },
  { key: "culture_customer",     name: "顧客起点",     description: "顧客視点での改善・価値提供" },
  { key: "culture_diversity",    name: "多様性",       description: "多様なバックグラウンドの活用" },
  { key: "culture_sustainability",name: "サステナ",    description: "環境・社会的責任への配慮" },
];

const STRATEGIC_KEYS = new Set(STRATEGIC_OPTIONS.map(o => o.key));
const CULTURAL_KEYS  = new Set(CULTURAL_OPTIONS.map(o => o.key));

const EvaluationSettings = () => {
  const { evalAxes, refreshEvalAxes, refreshItems } = useKaios();
  const { isAdmin } = useAuth();
  const readOnly = !isAdmin;

  const [selectedStrategic, setSelectedStrategic] = useState<string>("");
  const [selectedCultural,  setSelectedCultural]  = useState<string>("");
  const [savedStrategic,    setSavedStrategic]    = useState<string>("");
  const [savedCultural,     setSavedCultural]     = useState<string>("");
  const [isSaving,          setIsSaving]          = useState(false);
  const [history,           setHistory]           = useState<any[]>([]);

  // evalAxes から現在の選択を読み込む
  useEffect(() => {
    const strategic = evalAxes.find(a => STRATEGIC_KEYS.has(a.key));
    const cultural  = evalAxes.find(a => CULTURAL_KEYS.has(a.key));
    const sKey = strategic?.key ?? "";
    const cKey = cultural?.key  ?? "";
    setSelectedStrategic(sKey);
    setSelectedCultural(cKey);
    setSavedStrategic(sKey);
    setSavedCultural(cKey);
  }, [evalAxes]);

  const fetchHistory = useCallback(async () => {
    const { data, error } = await supabase
      .from("eval_settings_history")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    if (!error && data) setHistory(data as any[]);
  }, []);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const hasChanges =
    selectedStrategic !== savedStrategic ||
    selectedCultural  !== savedCultural;

  // 選択軸を DB に保存（upsert）
  const upsertCustomAxis = async (
    currentKey: string,
    newKey: string,
    options: typeof STRATEGIC_OPTIONS,
    sortOrder: number,
  ) => {
    const chosen = options.find(o => o.key === newKey);
    if (!chosen) return;

    // 既存の同種レコードを削除
    if (currentKey && currentKey !== newKey) {
      await supabase.from("eval_axes").delete().eq("key", currentKey);
    }

    // 既に同じキーがあれば更新、なければ挿入
    const existing = evalAxes.find(a => a.key === newKey);
    if (existing) {
      await supabase.from("eval_axes").update({
        name: chosen.name,
        description: chosen.description,
        weight: 20,
        is_active: true,
      }).eq("id", existing.id);
    } else {
      await supabase.from("eval_axes").insert({
        name: chosen.name,
        key: chosen.key,
        description: chosen.description,
        tooltip: chosen.description,
        weight: 20,
        default_value: 20,
        sort_order: sortOrder,
        left_label: "低 (0%)",
        right_label: "高 (100%)",
      });
    }
  };

  // 固定3軸を DB に確実に存在させる
  const ensureFixedAxes = async () => {
    for (let i = 0; i < FIXED_AXES.length; i++) {
      const axis = FIXED_AXES[i];
      const existing = evalAxes.find(a => a.key === axis.key);
      if (!existing) {
        await supabase.from("eval_axes").insert({
          name: axis.name,
          key: axis.key,
          description: axis.description,
          tooltip: axis.description,
          weight: 20,
          default_value: 20,
          sort_order: i + 1,
          left_label: "低 (0%)",
          right_label: "高 (100%)",
        });
      } else if (existing.weight !== 20) {
        await supabase.from("eval_axes").update({ weight: 20, is_active: true }).eq("id", existing.id);
      }
    }
  };

  const handleSave = async () => {
    if (!selectedStrategic) { toast.error("戦略軸を選択してください"); return; }
    if (!selectedCultural)  { toast.error("文化軸を選択してください");   return; }

    setIsSaving(true);
    try {
      await ensureFixedAxes();
      await upsertCustomAxis(savedStrategic, selectedStrategic, STRATEGIC_OPTIONS, 4);
      await upsertCustomAxis(savedCultural,  selectedCultural,  CULTURAL_OPTIONS,  5);

      // 評価方針は今後の新規提案にのみ適用される（過去スコアは固定）。
      // 履歴保存
      await supabase.from("eval_settings_history").insert({
        speed: 20,
        cross_functional: 20,
        reproducibility_weight: 20,
        cost_efficiency: 20,
        innovation: 20,
        updated_by: "管理者",
      } as any);

      setSavedStrategic(selectedStrategic);
      setSavedCultural(selectedCultural);
      await Promise.all([refreshItems(), refreshEvalAxes(), fetchHistory()]);

      toast.success("評価方針を保存しました", {
        description: "今後の新規提案からこの方針で採点されます（過去スコアは変更されません）",
      });
    } catch (e) {
      toast.error("保存に失敗しました");
    } finally {
      setIsSaving(false);
    }
  };

  // 全件AIスコア再計算は廃止（過去スコアは確定スナップショットとして固定）。


  const strategicLabel = STRATEGIC_OPTIONS.find(o => o.key === selectedStrategic)?.name ?? "未選択";
  const culturalLabel  = CULTURAL_OPTIONS.find(o  => o.key === selectedCultural)?.name  ?? "未選択";

  return (
    <TooltipProvider delayDuration={150}>
      <main className="flex-1 bg-kaios-surface overflow-auto">
        <div className="p-4 sm:p-6 max-w-[1200px] mx-auto space-y-6">

          {/* ── ヘッダー ── */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">評価方針設定</h1>
              <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
                固定3軸（60点）は全社共通です。会社の方針に合わせて戦略軸・文化軸を1つずつ選んでください。
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <History className="w-4 h-4" />変更履歴
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader><DialogTitle>変更履歴</DialogTitle></DialogHeader>
                  <div className="space-y-3 mt-2 max-h-[400px] overflow-auto">
                    {history.length > 0 ? history.map((entry: any, i: number) => (
                      <div key={i} className="p-3 rounded-lg border border-border bg-muted/30 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{entry.updated_by || "管理者"}</span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(entry.created_at).toLocaleString("ja-JP")}
                          </span>
                        </div>
                      </div>
                    )) : (
                      <p className="text-sm text-muted-foreground text-center py-4">変更履歴はまだありません</p>
                    )}
                  </div>
                  <DialogFooter><DialogClose asChild><Button variant="outline">閉じる</Button></DialogClose></DialogFooter>
                </DialogContent>
              </Dialog>

              <Button
                size="sm"
                className="gap-1.5"
                onClick={handleSave}
                disabled={readOnly || !hasChanges || isSaving}
              >
                {isSaving
                  ? <Loader2 className="w-4 h-4 animate-spin" />
                  : <Save className="w-4 h-4" />}
                {isSaving ? "保存中..." : "設定を保存"}
              </Button>
            </div>
          </div>

          {readOnly && (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
              <Lock className="w-4 h-4" />
              マネージャー権限では評価方針の<strong>閲覧のみ</strong>可能です。変更は管理者にご依頼ください。
            </div>
          )}

          {/* ── 固定評価軸 / 戦略軸 / 文化軸（3ブロック横並び） ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 固定評価軸 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>固定評価軸</span>
                  <span className="text-primary">60%</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {FIXED_AXES.map(axis => (
                  <div key={axis.key} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm text-foreground truncate">{axis.name}</span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button type="button" className="text-muted-foreground hover:text-foreground shrink-0">
                            <Info className="w-3.5 h-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-[220px]">
                          <p className="text-xs whitespace-pre-wrap">{axis.detail}</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <span className="text-sm font-bold text-foreground shrink-0">20%</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* 戦略軸 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>戦略軸</span>
                  <span className="text-primary">20%</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={selectedStrategic} onValueChange={setSelectedStrategic} disabled={readOnly}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="選択してください" />
                  </SelectTrigger>
                  <SelectContent>
                    {STRATEGIC_OPTIONS.map(opt => (
                      <SelectItem key={opt.key} value={opt.key}>{opt.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* 文化軸 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>文化軸</span>
                  <span className="text-primary">20%</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={selectedCultural} onValueChange={setSelectedCultural} disabled={readOnly}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="選択してください" />
                  </SelectTrigger>
                  <SelectContent>
                    {CULTURAL_OPTIONS.map(opt => (
                      <SelectItem key={opt.key} value={opt.key}>{opt.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          </div>

          <p className="text-sm text-muted-foreground text-center">
            上記の評価項目・割合で、改善提案をAIが評価・スコアリングします。
          </p>
        </div>
      </main>
    </TooltipProvider>
  );
};

export default EvaluationSettings;
