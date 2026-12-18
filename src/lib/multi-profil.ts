import { optimiser, type BarreOptimisee, type PositionMarge, type OptionsOptimisation, type Piece, type ResultatOptimisation } from "./optimizer";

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

/** Comment choisir parmi les longueurs en vente : le moins de matiere achetee, ou le moins de barres a manipuler. */
export type CritereLongueur = "matiere" | "barres";

export interface ComparaisonLongueur {
  /** Longueur d'une barre ; 0 pour la ligne « mélange de longueurs ». */
  longueur: number;
  /** Pour le mélange : composition, ex. « 1 × 3000 + 1 × 1000 ». */
  detail?: string;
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

/** Totaux d'un resultat a partir de ses barres (memes formules que optimiser). */
function retotaliser(r: ResultatOptimisation, barres: BarreOptimisee[]): ResultatOptimisation {
  const somme = (f: (b: BarreOptimisee) => number) => barres.reduce((s, b) => s + f(b), 0);
  const nbBarresStock = barres.filter((b) => b.origine === "stock").length;
  const longueurTotale = somme((b) => b.longueurBrute);
  const longueurUtile = somme((b) => b.longueurUtilisee);
  const longueurChutes = somme((b) => b.chute);
  const longueurChutesReutilisables = barres.filter((b) => b.chuteReutilisable).reduce((s, b) => s + b.chute, 0);
  const consomme = longueurTotale - longueurChutesReutilisables;
  return {
    ...r,
    barres, nbBarres: barres.length, nbBarresStock, nbBarresDefaut: barres.length - nbBarresStock,
    longueurTotale, longueurUtile, longueurChutes, longueurChutesReutilisables,
    longueurDechets: longueurChutes - longueurChutesReutilisables,
    rendement: longueurTotale > 0 ? (longueurUtile / longueurTotale) * 100 : 0,
    rendementHorsChutesReutilisables: consomme > 0 ? (longueurUtile / consomme) * 100 : 0,
    longueurTraitsScie: somme((b) => b.longueurTraitsScie),
    longueurMarges: somme((b) => b.longueurBrute - b.longueurBarre),
    pourcentageChutes: longueurTotale > 0 ? (longueurChutes / longueurTotale) * 100 : 0,
  };
}

/**
 * Melange de longueurs : chaque barre NEUVE est remplacee par la plus courte des longueurs en vente
 * qui contient encore ses pieces (les coupes ne changent pas, seule la chute raccourcit).
 */
function raccourcirBarres(r: ResultatOptimisation, longueurs: number[], o: { margeSecurite: number; traitScie: number; positionMarge: PositionMarge; seuil: number }): ResultatOptimisation {
  const ts = Math.max(0, o.traitScie);
  const barres = r.barres.map((b) => {
    if (b.origine !== "defaut" || b.coupes.length === 0) return b;
    const n = b.coupes.length;
    const entre = (n - 1) * ts;
    const besoin = b.longueurUtilisee + entre + o.margeSecurite;
    const nouvelle = longueurs.find((l) => l >= besoin - 1e-9);
    if (nouvelle === undefined || nouvelle >= b.longueurBrute) return b;
    const utile = nouvelle - o.margeSecurite;
    const reste = utile - b.longueurUtilisee - entre;
    const traitFinal = Math.min(Math.max(0, reste), ts);
    const chute = Math.max(0, reste - traitFinal);
    const debut = o.positionMarge === "fin" ? 0 : o.positionMarge === "deux-bouts" ? o.margeSecurite / 2 : o.margeSecurite;
    return {
      ...b, longueurBrute: nouvelle, longueurBarre: utile, chute, longueurTraitsScie: entre + traitFinal,
      coupeFinale: reste > 1e-9, margeDebut: debut, margeFin: o.margeSecurite - debut,
      chuteReutilisable: chute > 0 && chute >= o.seuil,
    };
  });
  return retotaliser(r, barres);
}

const detailBarres = (r: ResultatOptimisation) => {
  const m = new Map<number, number>();
  for (const b of r.barres) if (b.origine === "defaut") m.set(b.longueurBrute, (m.get(b.longueurBrute) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[0] - a[0]).map(([l, n]) => `${n} × ${l}`).join(" + ");
};

const plusGrandeChuteReutilisable =(r: ResultatOptimisation) =>
  r.barres.reduce((m, b) => (b.chuteReutilisable && b.chute > m ? b.chute : m), 0);

export function optimiserParProfil(
  pieces: Piece[],
  longueurs: Record<string, number>,
  options: Omit<OptionsOptimisation, "longueurBarreUtileDefaut" | "longueurBarreBruteDefaut"> & { longueurBarreDefaut: number; seuilsProfils?: Record<string, number>; seuilChuteDefaut?: number; longueursDisponibles?: number[]; critereLongueur?: CritereLongueur; melangerLongueurs?: boolean },
): ResultatMulti {
  const { longueurBarreDefaut, seuilsProfils = {}, seuilChuteDefaut, longueursDisponibles = [], critereLongueur = "matiere", melangerLongueurs = true, ...rest } = options;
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
    // Ordre de preference entre deux resultats selon le critere (chute reutilisable en dernier recours)
    const meilleureQue = (a: ResultatOptimisation, b: ResultatOptimisation, strict = false) => {
      const cle = (r: ResultatOptimisation) => (critereLongueur === "barres" ? [r.nbBarresDefaut, achete(r)] : [achete(r), r.nbBarresDefaut]);
      const ka = cle(a), kb = cle(b);
      for (let i = 0; i < 2; i++) if (Math.abs(ka[i] - kb[i]) > 1e-9) return ka[i] < kb[i];
      return !strict && plusGrandeChuteReutilisable(a) > plusGrandeChuteReutilisable(b);
    };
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
        choix = valides.reduce((m, c) => (meilleureQue(c.r, m.r) ? c : m));
      }
      const meilleureSeule = choix;
      comparaison = essais.map((e) => ({ longueur: e.l, nb: e.c ? e.c.r.nbBarresDefaut : null, total: e.c ? achete(e.c.r) : null, retenue: false }));
      // Melange : on raccourcit les barres peu remplies. Retenu seulement s'il fait acheter strictement moins de matiere.
      if (melangerLongueurs && valides.length > 0 && longueursDisponibles.length > 1) {
        const seuil = seuilPourProfil(profil, seuilsProfils, seuilChuteDefaut ?? rest.seuilChuteReutilisable);
        const melanges = valides.map((c) => ({ ...c, r: raccourcirBarres(c.r, longueursDisponibles, { margeSecurite: rest.margeSecurite, traitScie: rest.traitScie, positionMarge: rest.positionMarge ?? "debut", seuil }) }));
        const meilleur = melanges.reduce((m, c) => (meilleureQue(c.r, m.r) ? c : m));
        const tousMemeLongueur = new Set(meilleur.r.barres.filter((b) => b.origine === "defaut").map((b) => b.longueurBrute)).size <= 1;
        if (!tousMemeLongueur && meilleureQue(meilleur.r, meilleureSeule.r, true)) {
          const lMax = Math.max(...meilleur.r.barres.filter((b) => b.origine === "defaut").map((b) => b.longueurBrute));
          choix = { ...meilleur, lb: lMax };
          comparaison.push({ longueur: 0, detail: detailBarres(meilleur.r), nb: meilleur.r.nbBarresDefaut, total: achete(meilleur.r), retenue: true });
        }
      }
      if (!comparaison.some((c) => c.retenue)) comparaison = comparaison.map((c, i) => ({ ...c, retenue: essais[i].c === choix }));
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
  // Barres neuves regroupees par longueur : plusieurs lignes si on melange des longueurs
  const lignesDe = (rp: ResultatProfil | undefined, resultat: ResultatOptimisation, profil: string | null): LigneCommande[] => {
    const groupes = new Map<number, number>();
    for (const b of resultat.barres) if (b.origine === "defaut") groupes.set(b.longueurBrute, (groupes.get(b.longueurBrute) ?? 0) + 1);
    if (groupes.size <= 1) return [{ profil, nb: resultat.nbBarresDefaut, longueurBarre: rp?.longueurBarre ?? longueurBarreDefaut, stock: resultat.nbBarresStock }];
    return [...groupes.entries()].sort((x, y) => y[0] - x[0]).map(([l, n], i) => ({ profil, nb: n, longueurBarre: l, stock: i === 0 ? resultat.nbBarresStock : 0 }));
  };
  if (r.profils.length > 1) return r.profils.flatMap((rp) => lignesDe(rp, rp.resultat, libelleProfil(rp.profil)));
  return lignesDe(r.profils[0], r.profils[0]?.resultat ?? r, null);
}

/** Longueur totale des barres et chutes prises dans le stock (mm). */
export const longueurDuStock = (r: ResultatMulti) =>
  r.barres.filter((b) => b.origine === "stock").reduce((s, b) => s + b.longueurBrute, 0);

/** Texte « + 5 barres ou chutes prises dans le stock » (vide s'il n'y en a pas). */
export const texteStock = (n: number) =>
  n <= 0 ? "" : `+ ${n} ${n > 1 ? "barres ou chutes prises" : "barre ou chute prise"} dans le stock`;
