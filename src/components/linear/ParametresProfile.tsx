import { formatNombre as fmt } from "@/lib/format-number";
import { Label } from "@/components/ui/label";
import { useEffect, useState } from "react";
import { ChevronUp, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { POSITION_MARGE_LABELS, type PositionMarge, type Strategie } from "@/lib/optimizer";
import { seuilPourProfil } from "@/lib/multi-profil";
import { ChampNombre } from "@/components/ChampNombre";
import { lireMethodeCoupe, METHODES_COUPE } from "@/lib/cut-method";
import type { ReactNode } from "react";
import type { LinearApp } from "@/hooks/use-linear-app";
import { FicheIndexLien } from "@/components/famille/FicheIndexLien";
import { useFichesProfils } from "@/lib/fiches-profils";

/** Carte « Parametres du profile » (barre, marge, trait de scie, strategie). */
export function ParametresProfile({ app }: { app: LinearApp }) {
  const { carte: fiches, lier: lierFiche } = useFichesProfils();
  const { melangerLongueurs, setMelangerLongueurs, critereLongueur, setCritereLongueur, longueursTexte, setLongueursTexte, longueursDisponibles, erreursChamps, longueurBarre, longueurUtile, longueursProfils, margeSecurite, marquerVide, methodeCoupe, positionMarge, profilsNommes, resultat, setLongueurBarre, setLongueursProfils, setMargeSecurite, setMethodeCoupe, setPositionMarge, setResultat, setSeuilChute, setSeuilsProfils, setStrategie, setTraitScie, seuilChute, seuilsProfils, stock, strategie, traitScie } = app;
  // Replie par defaut : ces reglages changent rarement. Ils s'ouvrent seuls si un champ est en erreur.
  const [ouvert, setOuvert] = useState(false);
  const enErreur = [...erreursChamps].some((k) => !k.startsWith("piece-") && !k.startsWith("stock-"));
  useEffect(() => { if (enErreur) setOuvert(true); }, [enErreur]);
  const resume = [
    longueursDisponibles.length > 0 ? `Barres ${longueursDisponibles.map((l) => fmt(l)).join(" / ")} mm (${critereLongueur === "barres" ? "le moins de barres" : "le moins de matière"}${melangerLongueurs ? "" : ", sans mélange"})` : `Barre ${fmt(longueurBarre)} mm`,
    `marge ${fmt(margeSecurite)} mm (${POSITION_MARGE_LABELS[positionMarge].toLowerCase()})`,
    `trait de scie ${fmt(traitScie)} mm`,
    `chute mini ${fmt(seuilChute)} mm`,
    METHODES_COUPE[methodeCoupe],
    strategie === "priorite-stock" ? "chutes disponibles d'abord" : "minimum de barres",
    ...profilsNommes.filter((pr) => longueursProfils[pr] != null && longueursProfils[pr] !== longueurBarre).map((pr) => `${pr} : ${fmt(longueursProfils[pr]!)} mm`),
  ];
  return (
    <Card className="min-w-0">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 py-4">
        <div className="min-w-0 space-y-1.5">
          <CardTitle>Paramètres du profilé</CardTitle>
          {!ouvert && <p className="text-sm tabular-nums text-foreground">{resume.join(" · ")}</p>}
        </div>
        <Button variant="ghost" size="sm" className="gap-1.5" aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)}>
          {ouvert ? <>Replier <ChevronUp className="h-4 w-4" /></> : <><Pencil className="h-3.5 w-3.5" /> Modifier</>}
        </Button>
      </CardHeader>
      {ouvert && <CardContent className="grid gap-x-12 gap-y-2 lg:grid-cols-2">
        <div>
          <Section titre="Barres" />
          <Rang label="Barre de base" htmlFor="lb" aide="Utilisée pour les pièces sans profilé">
            <Mesure>
              <ChampNombre id="lb" value={longueurBarre} onChange={setLongueurBarre} onVide={(v) => marquerVide("lb", v)} erreur={erreursChamps.has("lb")} />
            </Mesure>
          </Rang>
          <Rang label="Longueurs en vente" htmlFor="ld" aide={longueursDisponibles.length > 0 ? "Linear compare les longueurs et leurs mélanges." : "Facultatif, séparées par des virgules. Vide : barre de base."} dernier={longueursDisponibles.length === 0}>
            <Mesure>
              <Input id="ld" inputMode="numeric" placeholder="ex. 1000, 2000, 3000" value={longueursTexte} onChange={(e) => setLongueursTexte(e.target.value)} />
            </Mesure>
          </Rang>
          {longueursDisponibles.length > 0 && (
            <>
              <Rang label="Je veux acheter…" htmlFor="critere-longueur">
                <Select value={critereLongueur} onValueChange={(v) => setCritereLongueur(v === "barres" ? "barres" : "matiere")}>
                  <SelectTrigger id="critere-longueur"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="matiere">le moins de matière</SelectItem>
                    <SelectItem value="barres">le moins de barres</SelectItem>
                  </SelectContent>
                </Select>
              </Rang>
              <Rang label="Mélanger les longueurs" htmlFor="melanger-longueurs" dernier>
                <label className="flex items-center justify-end gap-2 text-sm font-normal normal-case">
                  <input id="melanger-longueurs" type="checkbox" className="h-4 w-4 accent-foreground" checked={melangerLongueurs} onChange={(e) => setMelangerLongueurs(e.target.checked)} />
                  Autorisé
                </label>
              </Rang>
            </>
          )}
          <Section titre="Optimisation" />
          <Rang label="Stratégie" htmlFor="strategie" aide={strategie === "min-barres" ? "Utilise le moins de barres possible." : "Chutes et stock d'abord, puis barre neuve."}>
            <Select value={strategie} onValueChange={(v) => setStrategie(v as Strategie)}>
              <SelectTrigger id="strategie" aria-label="Stratégie d'optimisation">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="min-barres">Minimum de barres utilisées</SelectItem>
                <SelectItem value="priorite-stock">Utiliser d'abord les chutes disponibles</SelectItem>
              </SelectContent>
            </Select>
          </Rang>
          <Rang label={`Chute mini à conserver${profilsNommes.length > 0 ? " (sans profilé)" : ""}`} htmlFor="seuil-chute" dernier>
            <Mesure>
              <ChampNombre id="seuil-chute" value={seuilChute} onChange={(n) => setSeuilChute(Math.max(0, n))} onVide={(v) => marquerVide("seuil-chute", v)} erreur={erreursChamps.has("seuil-chute")} />
            </Mesure>
          </Rang>
        </div>
        <div>
          <Section titre="Coupe" />
          <Rang label="Trait de scie" htmlFor="ts">
            <Mesure>
              <ChampNombre id="ts" value={traitScie} onChange={setTraitScie} onVide={(v) => marquerVide("ts", v)} erreur={erreursChamps.has("ts")} />
            </Mesure>
          </Rang>
          <Rang label="Méthode de coupe" htmlFor="methode-coupe">
            <Select value={methodeCoupe} onValueChange={(v) => setMethodeCoupe(lireMethodeCoupe(v))}>
              <SelectTrigger id="methode-coupe"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(METHODES_COUPE).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Rang>
          <Rang label="Marge de sécurité" htmlFor="ms" aide={<>Longueur utile : <span className="font-semibold text-foreground">{fmt(longueurUtile)} mm</span></>}>
            <Mesure>
              <ChampNombre id="ms" value={margeSecurite} onChange={setMargeSecurite} onVide={(v) => marquerVide("ms", v)} erreur={erreursChamps.has("ms")} />
            </Mesure>
          </Rang>
          <Rang label="Position de la marge" htmlFor="position-marge" dernier>
            <Select value={positionMarge} onValueChange={(v) => {
              const position = v as PositionMarge;
              setPositionMarge(position);
              setResultat((r) => {
                if (!r) return r;
                const maj = (b: (typeof r.barres)[number]) => {
                  const marge = Math.max(0, b.longueurBrute - b.longueurBarre);
                  const debut = position === "fin" ? 0 : position === "deux-bouts" ? marge / 2 : marge;
                  return { ...b, margeDebut: debut, margeFin: marge - debut };
                };
                const profils = r.profils.map((rp) => ({ ...rp, resultat: { ...rp.resultat, barres: rp.resultat.barres.map(maj) } }));
                return { ...r, profils, barres: profils.flatMap((rp) => rp.resultat.barres) };
              });
            }}>
              <SelectTrigger id="position-marge"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(POSITION_MARGE_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Rang>
          {profilsNommes.length > 0 && (
            <>
              <Section titre="Par profilé" />
              <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)] gap-3 pb-1 text-xs font-medium text-muted-foreground sm:grid">
                <span>Profilé</span><span>Longueur de barre</span><span>Chute mini</span><span>Fiche technique</span>
              </div>
              {profilsNommes.map((pr) => (
                <div key={pr} className="grid grid-cols-2 items-center gap-3 border-b border-border/60 py-2 last:border-b-0 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
                  <span className="col-span-2 break-words text-sm font-medium sm:col-span-1">{pr}</span>
                  <Label htmlFor={`longueur-profile-${pr}`} className="sr-only">Longueur de barre de {pr}</Label>
                  <Mesure>
                    <ChampNombre
                      id={`longueur-profile-${pr}`}
                      className="h-8"
                      value={longueursProfils[pr] ?? longueurBarre}
                      onChange={(n) => setLongueursProfils((m) => ({ ...m, [pr]: n }))}
                      onVide={(v) => marquerVide(`longueur-profile-${pr}`, v)}
                      erreur={erreursChamps.has(`longueur-profile-${pr}`)}
                    />
                  </Mesure>
                  <Label htmlFor={`seuil-profile-${pr}`} className="sr-only">Chute mini à conserver de {pr}</Label>
                  <Mesure>
                    <ChampNombre
                      id={`seuil-profile-${pr}`}
                      className="h-8"
                      value={seuilPourProfil(pr, seuilsProfils, seuilChute)}
                      onChange={(n) => setSeuilsProfils((m) => ({ ...m, [pr]: Math.max(0, n) }))}
                      onVide={(v) => marquerVide(`seuil-profile-${pr}`, v)}
                      erreur={erreursChamps.has(`seuil-profile-${pr}`)}
                    />
                  </Mesure>
                  <div className="col-span-2 min-w-0 sm:col-span-1"><FicheIndexLien value={fiches[pr] ?? null} onChange={(f) => lierFiche(pr, f)} /></div>
                </div>
              ))}
              <p className="pt-1 text-xs text-muted-foreground">Les pièces sans profilé utilisent la barre de base.</p>
            </>
          )}
        </div>
      </CardContent>}
    </Card>
  );
}

/** Titre de section (Barres, Coupe, ...). */
function Section({ titre }: { titre: string }) {
  return <h3 className="pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-primary first:pt-0">{titre}</h3>;
}

/** Une ligne « reglage a gauche, champ a droite », avec une petite aide sous le nom. */
function Rang({ label, htmlFor, aide, dernier, children }: { label: string; htmlFor: string; aide?: ReactNode; dernier?: boolean; children: ReactNode }) {
  return (
    <div className={`grid items-center gap-x-6 gap-y-1 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)] ${dernier ? "" : "border-b border-border/60"}`}>
      <div className="min-w-0">
        <Label htmlFor={htmlFor} className="whitespace-normal text-sm font-medium normal-case">{label}</Label>
        {aide && <p className="mt-0.5 text-xs text-muted-foreground">{aide}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Champ avec l'unite « mm » a droite. */
function Mesure({ children }: { children: ReactNode }) {
  return <div className="parameter-measure">{children}<span aria-hidden="true">mm</span></div>;
}
