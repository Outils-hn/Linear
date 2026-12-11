import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

/** Petite flèche de tri dans un en-tête de tableau : « décroissant » → « croissant » → « décroissant »… */
export function BoutonTri({ sens, onClick, children }: { sens: "desc" | "asc" | null; onClick: () => void; children: React.ReactNode }) {
  const Icone = sens === "desc" ? ArrowDown : sens === "asc" ? ArrowUp : ArrowUpDown;
  const titre = sens === "desc" ? "Longueurs décroissantes : cliquer pour croissant" : sens === "asc" ? "Longueurs croissantes : cliquer pour décroissant" : "Trier par longueur décroissante";
  return (
    <button type="button" onClick={onClick} title={titre} aria-label={titre}
      className="inline-flex items-center gap-1 rounded px-1 py-0.5 -mx-1 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {children}
      <Icone className={`h-3.5 w-3.5 ${sens ? "text-foreground" : "text-muted-foreground"}`} aria-hidden />
    </button>
  );
}
