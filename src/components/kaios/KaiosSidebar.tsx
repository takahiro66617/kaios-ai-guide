import { useMemo } from "react";
import { Sparkles, LogOut } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useGuestProfile } from "@/contexts/GuestProfileContext";
import { useAuth } from "@/contexts/AuthContext";
import { useKaios } from "@/contexts/KaiosContext";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const baseMenu = [
  { title: "ダッシュボード", path: "/" },
  { title: "改善の提出", path: "/kaizen-input" },
  { title: "改善の一覧", path: "/improvements" },
  { title: "改善行動ランキング", path: "/impact" },
  { title: "類似事例を探す", path: "/similar-cases" },
];

// 管理者機能（管理者はフル、マネージャーは閲覧のみ評価方針設定にアクセス可）
const adminMenu = [
  { title: "評価方針設定", path: "/eval-settings" },
  { title: "アカウント管理", path: "/people" },
  { title: "グループ管理", path: "/admin/dashboard" },
];

function rankOf(values: Map<string, number>, id: string): number {
  const sorted = [...values.entries()].sort((a, b) => b[1] - a[1]);
  const idx = sorted.findIndex(([k]) => k === id);
  return idx === -1 ? sorted.length + 1 : idx + 1;
}

interface KaiosSidebarProps {
  open: boolean;
  onClose: () => void;
}

const KaiosSidebar = ({ open, onClose }: KaiosSidebarProps) => {
  const location = useLocation();
  const { levelTitle, levelProgress } = useGuestProfile();
  const { profile: authProfile, user, isAdmin, isManager, signOut } = useAuth();
  const { people, getKaizenByPerson } = useKaios();

  const mePerson = useMemo(
    () => (user ? people.find(p => p.userId === user.id) || null : null),
    [user, people]
  );

  const { yearRank, totalRank, level: lvl } = useMemo(() => {
    if (!mePerson) return { yearRank: null, totalRank: null, level: 1 };
    const currentYear = new Date().getFullYear();
    const yearMap = new Map<string, number>();
    const totalMap = new Map<string, number>();
    people.forEach(p => {
      const items = getKaizenByPerson(p.id);
      totalMap.set(p.id, items.reduce((s, i) => s + i.impactScore, 0));
      yearMap.set(p.id, items.filter(i => i.createdAt.startsWith(String(currentYear))).reduce((s, i) => s + i.impactScore, 0));
    });
    const myItems = getKaizenByPerson(mePerson.id);
    return {
      yearRank: rankOf(yearMap, mePerson.id),
      totalRank: rankOf(totalMap, mePerson.id),
      level: Math.max(1, Math.floor(myItems.length / 3) + 1),
    };
  }, [mePerson, people, getKaizenByPerson]);

  const showAdminMenu = isAdmin || isManager;

  return (
    <aside className={cn(
      "fixed inset-y-0 left-0 z-50 w-[250px] bg-card border-r border-border flex flex-col shrink-0 transition-transform duration-200 ease-in-out",
      "lg:relative lg:translate-x-0",
      open ? "translate-x-0" : "-translate-x-full",
    )}>
      <div className="p-5 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-primary-foreground" />
        </div>
        <span className="text-lg font-bold text-foreground tracking-tight">KAIOS</span>
      </div>

      <div className="px-5 pb-4 space-y-3 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-sm font-bold text-muted-foreground shrink-0">
            {mePerson?.avatarInitial || authProfile?.display_name?.[0] || "?"}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground truncate">{authProfile?.display_name || "メンバー"}</p>
            <p className="text-xs text-muted-foreground truncate">{mePerson?.department || ""}</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-foreground text-background">改善マスター</span>
          <span className="text-xl font-black text-foreground">Lv. {lvl}</span>
        </div>
        <Progress value={levelProgress} className="h-1.5" />

        {mePerson && (
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>今年度ランキング <span className="font-bold text-foreground">{yearRank}</span>位</span>
            <span>累計ランキング <span className="font-bold text-foreground">{totalRank}</span>位</span>
          </div>
        )}
      </div>

      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-auto">
        {baseMenu.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link key={item.title} to={item.path} onClick={onClose}
              className={cn(
                "block px-2 py-2 rounded-md text-sm transition-colors",
                isActive ? "font-bold text-primary" : "text-foreground hover:bg-muted",
              )}>
              {item.title}
            </Link>
          );
        })}

        {showAdminMenu && (
          <>
            <div className="px-2 pt-4 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">管理者機能</div>
            <div className="space-y-1.5">
              {adminMenu.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link key={item.title} to={item.path} onClick={onClose}
                    className={cn(
                      "block px-3 py-2 rounded-md border text-sm text-center transition-colors",
                      isActive ? "border-foreground bg-foreground text-background font-bold" : "border-border text-foreground hover:bg-muted",
                    )}>
                    {item.title}
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </nav>

      <div className="p-4 border-t border-border flex items-center justify-between text-xs">
        <Link to="/profile/edit" onClick={onClose} className="text-muted-foreground hover:text-foreground">
          プロフィール編集
        </Link>
        <button onClick={() => signOut()} className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
          ログアウト
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};

export default KaiosSidebar;
