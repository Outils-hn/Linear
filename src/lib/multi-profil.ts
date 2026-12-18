import { optimiser, type OptionsOptimisation, type Piece, type ResultatOptimisation } from "./optimizer";

/** Nombre maximal de longueurs differentes pour lancer le mode Ultra (mesure : plus de ~100 depasse 1 Go). */
export const MAX_LONGUEURS_ULTRA = 60;

export interface ResultatProfil {
  profil: string;
  longueurBarre: number;
  resultat: ResultatOptimisation;
  /** Borne minimale théorique de barres pour ce profilé. */
  borneMin: number;
  smartCut: boolean;
  /** Si plusieurs longueurs de barre sont proposees : le bilan de chacune (la retenue est marquee). */
  comparaison?: ComparaisonLongueur[];
}

export interface ComparaisonLongueur {
  longueur: number;
  /** Barres neuves a acheter avec cette longueur (null : une piece est trop longue pour elle). */
  nb: number | null;
  /** Matiere achetee en tout (mm). */
  total: number | null;
  retenue: boolean;
}

/** Texte saisi (« 1000, 2000 ; 3000 ») -> liste de longueurs positives, sans doublon, triee. */
export function lireLongueursDisponibles(texte: string): number[] {
  const out = new Set<number>();
  for (const m of texte.replace(/\s(?=\d{3}\b)/g, "").split(/[;,\s/]+/)) {
    const v = Number(m.replace(",", "."));
    if (Number.isFinite(v) && v > 0) out.add(v);
  }
  return [...out].sort((a, b) => a - b);
}

export type ResultatMulti = ResultatOptimisation & { profils: ResultatProfil[]; borneMin: number; optimal: boolean };

export const nomProfil = (p?: string) => (p ?? "").trim();
export const libelleProfil = (p?: string) => nomProfil(p) || "Sans profilé";

export function listeProfils(pieces: Piece[]): string[] {
  const out: string[] = [];
  for (const p of pieces) {
    const n = nomProfil(p.profil);
    if (!out.includes(n)) out.push(n);
  }
  return out;
}

export function longueurPourProfil(profil: string | undefined, longueurs: Record<string, number>, defaut: number) {
  const n = nomProfil(profil);
  return n && longueurs[n] > 0 ? longueurs[n] : defaut;
}

export function seuilPourProfil(profil: string | undefined, seuils: Record<string, number>, defaut?: number) {
  const n = nomProfil(profil);
  const d = defaut ?? 500;
  return n && seuils[n] !== undefined && seuils[n] >= 0 ? seuils[n] : d;
}

/**
 * Optimise profil par profil avec le moteur existant, puis assemble les
 * résultats (numérotation continue des barres, totaux recalculés).
 * Le stock est attribué aux pièces sans profil, ou au premier profil sinon.
 */
/** Borne minimale : ceil((Σ longueurs + traits) / longueur utile), un trait de moins par barre. */
export function borneMinimale(pieces: Piece[], utile: number, traitScie: number): number {
  let total = 0;
  let n = 0;
  for (const p of pieces) {
    if (p.longueur <= 0 || p.longueur > utile) continue;
    total += p.longueur * p.quantite;
    n += p.quantite;
  }
  if (n === 0 || utile <= 0) return 0;
  const k = Math.max(0, traitScie);
  return Math.ceil((total + n * k) / (utile + k) - 1e-9);
}

export interface PieceTropLongue {
  id: string;
  nom: string;
  longueur: number;
  profil: string;
  longueurUtile: number;
}

/**
 * Pièces impossibles à placer car plus longues que la plus grande barre utile
 * de leur profilé (barre par défaut ou barre de stock attribuée à ce profilé).
 * Même règle d'attribution du stock que optimiserParProfil.
 */
export function piecesTropLongues(
  pieces: Piece[],
  longueurs: Record<string, number>,
  options: { longueurBarreDefaut: number; margeSecurite: number; stock?: OptionsOptimisation["stock"]; longueursDisponibles?: number[] },
): PieceTropLongue[] {
  const profils = listeProfils(pieces);
  const profilStock = profils.includes("") ? "" : profils[0];
  const out: PieceTropLongue[] = [];
  for (const p of pieces) {
    if (!(p.longueur > 0) || !(p.quantite > 0)) continue;
    const profil = nomProfil(p.profil);
    const imposee = nomProfil(profil) && longueurs[nomProfil(profil)] > 0;
    const dispo = options.longueursDisponibles ?? [];
    const brute = !imposee && dispo.length > 0 ? Math.max(...dispo) : longueurPourProfil(profil, longueurs, options.longueurBarreDefaut);
    const utileDefaut = Math.max(0, brute - options.margeSecurite);
    const utilesStock = profil === profilStock
      ? (options.stock ?? []).filter((s) => s.quantite > 0 && s.longueur > 0)
          .map((s) => s.longueur - (s.appliquerMarge === false ? 0 : options.margeSecurite))
      : [];
    const utile = Math.max(utileDefaut, ...utilesStock);
    if (p.longueur > utile) out.push({ id: p.id, nom: p.nom, longueur: p.longueur, profil, longueurUtile: utile });
  }
  return out;
}

const plusGrandeChuteReutilisable =(r: ResultatOptimisation) =>
  r.barres.reduce((m, b) => (b.chuteReutilisable && b.chute > m ? b.chute : m), 0);

export function optimiserParProfil(
  pieces: Piece[],
  longueurs: Record<string, number>,
  options: Omit<OptionsOptimisation, "longueurBarreUtileDefaut" | "longueurBarreBruteDefaut"> & { longueurBarreDefaut: number; seuilsProfils?: Record<string, number>; seuilChuteDefaut?: number; longueursDisponibles?: number[] },
): ResultatMulti {
  const { longueurBarreDefaut, seuilsProfils = {}, seuilChuteDefaut, longueursDisponibles = [], ...rest } = options;
  const profils = listeProfils(pieces);
  const profilStock = profils.includes("") ? "" : profils[0];
  const res: ResultatProfil[] = [];
  let index = 0;
  for (const profil of profils) {
    const pp = pieces.filter((p) => nomProfil(p.profil) === profil);
    const calcul = (lb: number) => {
      const opts: OptionsOptimisation = {
        ...rest,
        longueurBarreBruteDefaut: lb,
        longueurBarreUtileDefaut: Math.max(0, lb - rest.margeSecurite),
        stock: profil === profilStock ? rest.stock : [],
        seuilChuteReutilisable: seuilPourProfil(profil, seuilsProfils, seuilChuteDefaut ?? rest.seuilChuteReutilisable),
        modeUltra: false,
      };
      const stockUtiles = (opts.stock ?? []).filter((s) => s.quantite > 0).map((s) => s.longueur - (s.appliquerMarge === false ? 0 : rest.margeSecurite));
      const borne = borneMinimale(pp, Math.max(opts.longueurBarreUtileDefaut, ...stockUtiles), rest.traitScie);
      let r = optimiser(pp, opts);
      let smartCut = false;
      // Ultra explose en memoire au-dela d'une centaine de longueurs differentes : on garde alors le calcul rapide.
      const nbLongueurs = new Set(pp.map((p) => p.longueur)).size;
      if (r.nbBarres > borne && rest.strategie === "min-barres" && nbLongueurs <= MAX_LONGUEURS_ULTRA) {
        smartCut = true;
        const u = optimiser(pp, { ...opts, modeUltra: true });
        if (u.nbBarres < r.nbBarres || (u.nbBarres === r.nbBarres && plusGrandeChuteReutilisable(u) > plusGrandeChuteReutilisable(r))) r = u;
      }
      return { lb, r, borne, smartCut };
    };
    // Matiere neuve achetee (les barres du stock ne comptent pas)
    const achete = (r: ResultatOptimisation) => r.barres.filter((b) => b.origine === "defaut").reduce((t, b) => t + b.longueurBrute, 0);
    const imposee = profil !== "" && longueurs[profil] > 0;
    let choix: ReturnType<typeof calcul>;
    let comparaison: ComparaisonLongueur[] | undefined;
    if (!imposee && longueursDisponibles.length > 0) {
      // Plusieurs longueurs en vente : on essaie chacune et on garde celle qui fait acheter le moins de matiere
      // (a egalite : moins de barres, puis la plus grande chute reutilisable).
      const plusLongue = Math.max(0, ...pp.filter((p) => p.longueur > 0 && p.quantite > 0).map((p) => p.longueur));
      const essais = longueursDisponibles.map((l) => ({ l, ok: l - rest.margeSecurite >= plusLongue, c: l - rest.margeSecurite >= plusLongue ? calcul(l) : null }));
      const valides = essais.filter((e) => e.c !== null).map((e) => e.c!);
      if (valides.length === 0) {
        // Aucune longueur ne convient : on calcule avec la plus grande (les pieces trop longues sont signalees avant le calcul)
        choix = calcul(Math.max(...longueursDisponibles));
      } else {
        choix = valides.reduce((m, c) => {
          const a = achete(c.r), b = achete(m.r);
          if (a !== b) return a < b ? c : m;
          if (c.r.nbBarresDefaut !== m.r.nbBarresDefaut) return c.r.nbBarresDefaut < m.r.nbBarresDefaut ? c : m;
          return plusGrandeChuteReutilisable(c.r) > plusGrandeChuteReutilisable(m.r) ? c : m;
        });
      }
      comparaison = essais.map((e) => ({ longueur: e.l, nb: e.c ? e.c.r.nbBarresDefaut : null, total: e.c ? achete(e.c.r) : null, retenue: e.c === choix }));
    } else {
      choix = calcul(longueurPourProfil(profil, longueurs, longueurBarreDefaut));
    }
    const { lb, r, borne, smartCut } = choix;
    for (const b of r.barres) {
      b.index = ++index;
      b.profil = profil;
    }
    res.push({ profil, longueurBarre: lb, resultat: r, borneMin: borne, smartCut, comparaison });
  }
  const barres = res.flatMap((p) => p.resultat.barres);
  const sum = (k: keyof ResultatOptimisation) => res.reduce((s, p) => s + (p.resultat[k] as number), 0);
  const longueurTotale = sum("longueurTotale");
  const longueurUtile = sum("longueurUtile");
  const longueurChutes = sum("longueurChutes");
  const longueurChutesReutilisables = sum("longueurChutesReutilisables");
  const consomme = longueurTotale - longueurChutesReutilisables;
  return {
    barres,
    nbBarres: barres.length,
    nbBarresStock: sum("nbBarresStock"),
    nbBarresDefaut: sum("nbBarresDefaut"),
    longueurTotale,
    longueurUtile,
    longueurChutes,
    longueurDechets: sum("longueurDechets"),
    longueurChutesReutilisables,
    rendement: longueurTotale > 0 ? (longueurUtile / longueurTotale) * 100 : 0,
    rendementHorsChutesReutilisables: consomme > 0 ? (longueurUtile / consomme) * 100 : 0,
    longueurTraitsScie: sum("longueurTraitsScie"),
    longueurMarges: sum("longueurMarges"),
    pourcentageChutes: longueurTotale > 0 ? (longueurChutes / longueurTotale) * 100 : 0,
    profils: res.filter((p) => p.resultat.nbBarres > 0),
    borneMin: res.reduce((s, p) => s + p.borneMin, 0),
    optimal: res.every((p) => p.resultat.nbBarres <= p.borneMin),
  };
}

/** Une ligne du bandeau « Barres a commander » (ecran et PDF). */
export interface LigneCommande {
  /** Libelle du profile, ou null s'il n'y a qu'un profile. */
  profil: string | null;
  /** Barres neuves a commander (les barres et chutes du stock ne sont PAS comptees). */
  nb: number;
  longueurBarre: number;
  /** Barres ou chutes prises dans le stock pour ce profile. */
  stock: number;
}

/**
 * Ce qu'il faut vraiment commander : seulement les barres de base.
 * Les barres et chutes deja disponibles (strategie « priorite stock ») sont annoncees a part.
 */
export function lignesCommande(r: ResultatMulti, longueurBarreDefaut: number): LigneCommande[] {
  if (r.profils.length > 1) {
    return r.profils.map((rp) => ({
      profil: libelleProfil(rp.profil), nb: rp.resultat.nbBarresDefaut, longueurBarre: rp.longueurBarre, stock: rp.resultat.nbBarresStock,
    }));
  }
  return [{ profil: null, nb: r.nbBarresDefaut, longueurBarre: r.profils[0]?.longueurBarre ?? longueurBarreDefaut, stock: r.nbBarresStock }];
}

/** Longueur totale des barres et chutes prises dans le stock (mm). */
export const longueurDuStock = (r: ResultatMulti) =>
  r.barres.filter((b) => b.origine === "stock").reduce((s, b) => s + b.longueurBrute, 0);

/** Texte « + 5 barres ou chutes prises dans le stock » (vide s'il n'y en a pas). */
export const texteStock = (n: number) =>
  n <= 0 ? "" : `+ ${n} ${n > 1 ? "barres ou chutes prises" : "barre ou chute prise"} dans le stock`;
