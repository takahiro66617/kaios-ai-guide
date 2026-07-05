import { useMemo } from "react";
import { Menu, Bell, Plus, ChevronDown, LogOut, UserCog } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { useKaios } from "@/contexts/KaiosContext";

interface KaiosHeaderProps {
  onMenuToggle: () => void;
}

const KaiosHeader = ({ onMenuToggle }: KaiosHeaderProps) => {
  const navigate = useNavigate();
  const { user, profile: authProfile, signOut } = useAuth();
  const { people } = useKaios();

  const mePerson = useMemo(
    () => (user ? people.find(p => p.userId === user.id) || null : null),
    [user, people]
  );

  return (
    <header className="h-14 bg-card border-b border-border flex items-center justify-between px-4 sm:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenuToggle}>
        <Menu className="w-5 h-5" />
      </Button>

      <div className="flex items-center gap-3 ml-auto">
        <button className="relative text-muted-foreground hover:text-foreground" aria-label="通知">
          <Bell className="w-5 h-5" />
        </button>

        <Link to="/kaizen-input">
          <Button size="sm" className="gap-1 rounded-full">
            改善の提出
            <Plus className="w-3.5 h-3.5" />
          </Button>
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 pl-1">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0">
                {mePerson?.avatarInitial || authProfile?.display_name?.[0] || "?"}
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-sm font-medium text-foreground leading-tight">{authProfile?.display_name || "メンバー"}</p>
                <p className="text-xs text-muted-foreground leading-tight">{mePerson?.department || ""}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => navigate("/profile/edit")}>
              <UserCog className="w-4 h-4 mr-2" />
              プロフィール編集
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => signOut()}>
              <LogOut className="w-4 h-4 mr-2" />
              ログアウト
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default KaiosHeader;
