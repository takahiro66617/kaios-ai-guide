import { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useKaios } from "@/contexts/KaiosContext";
import { PersonImpactSummary } from "@/components/kaios/PersonImpactSummary";
import { ImprovementsTable } from "@/components/kaios/ImprovementsTable";

const AccountInfoPage = () => {
  const { personId } = useParams<{ personId: string }>();
  const navigate = useNavigate();
  const { getPersonById, getKaizenByPerson } = useKaios();

  const person = personId ? getPersonById(personId) : undefined;
  const personItems = useMemo(() => (personId ? getKaizenByPerson(personId) : []), [personId, getKaizenByPerson]);

  if (!person) {
    return (
      <main className="flex-1 bg-kaios-surface overflow-auto">
        <div className="p-6 max-w-[1200px] mx-auto">
          <p className="text-sm text-muted-foreground">該当するアカウントが見つかりません。</p>
          <Button variant="outline" size="sm" className="mt-3 gap-1" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4" />戻る
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 bg-kaios-surface overflow-auto">
      <div className="p-4 sm:p-6 max-w-[1200px] mx-auto space-y-4">
        <Button variant="ghost" size="sm" className="gap-1 -ml-2" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />戻る
        </Button>

        <Card>
          <CardContent className="p-4 sm:p-6 flex items-start gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-xl font-bold text-primary shrink-0">
              {person.avatarInitial}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold text-foreground">{person.name}</h1>
                {person.role && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{person.role}</span>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">{person.department}</p>
            </div>
          </CardContent>
        </Card>

        <PersonImpactSummary person={person} items={personItems} />

        <Card>
          <CardContent className="p-4">
            <p className="text-sm font-bold text-foreground mb-3">改善一覧</p>
            <ImprovementsTable items={personItems} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
};

export default AccountInfoPage;
