import { expect, test } from "bun:test";
import { optimiserParProfil, lireLongueursDisponibles, lignesCommande, piecesTropLongues } from "./multi-profil";

const base = { margeSecurite: 0, positionMarge: "debut", traitScie: 3, strategie: "min-barres", stock: [] };
const pieces = (liste) => liste.map(([longueur, quantite], i) => ({ id: String(i), nom: `P${i}`, longueur, quantite, profil: "" }));

test("lecture de la saisie : virgules, points-virgules, espaces, doublons, valeurs fausses", () => {
  expect(lireLongueursDisponibles("1000, 2000 ; 3000")).toEqual([1000, 2000, 3000]);
  expect(lireLongueursDisponibles("3000 1000 1000 abc -5 0")).toEqual([1000, 3000]);
  expect(lireLongueursDisponibles("")).toEqual([]);
});

test("sans liste : comportement inchange (barre de base)", () => {
  const r = optimiserParProfil(pieces([[900, 3]]), {}, { ...base, longueurBarreDefaut: 2000 });
  expect(r.profils[0].longueurBarre).toBe(2000);
  expect(r.profils[0].comparaison).toBeUndefined();
});

test("choisit la longueur qui fait acheter le moins de matiere", () => {
  // 3 x 900 (+ traits) : 1 barre de 3000, ou 2 de 2000 (4000), ou 3 de 1000 (3000)
  const r = optimiserParProfil(pieces([[900, 3]]), {}, { ...base, longueurBarreDefaut: 6000, longueursDisponibles: [1000, 2000, 3000] });
  const rp = r.profils[0];
  expect(rp.longueurBarre).toBe(3000);
  expect(lignesCommande(r, 6000)[0]).toMatchObject({ nb: 1, longueurBarre: 3000 });
  expect(rp.comparaison.map((c) => [c.longueur, c.nb, c.total])).toEqual([[1000, 3, 3000], [2000, 2, 4000], [3000, 1, 3000]]);
  expect(rp.comparaison.filter((c) => c.retenue).length).toBe(1);
});

test("egalite de matiere : moins de barres", () => {
  // 3 x 900 : 3 x 1000 = 3000 et 1 x 3000 = 3000 -> la 3000 (1 barre)
  const r = optimiserParProfil(pieces([[900, 3]]), {}, { ...base, longueurBarreDefaut: 6000, longueursDisponibles: [1000, 3000] });
  expect(r.profils[0].longueurBarre).toBe(3000);
});

test("ecarte une longueur trop courte pour la plus grande piece", () => {
  const r = optimiserParProfil(pieces([[1500, 2]]), {}, { ...base, longueurBarreDefaut: 6000, longueursDisponibles: [1000, 2000, 3000] });
  const rp = r.profils[0];
  expect(rp.comparaison[0]).toMatchObject({ longueur: 1000, nb: null, retenue: false });
  expect(rp.longueurBarre).toBe(2000); // 2 x 2000 = 4000 mm achetes, contre 2 x 3000 = 6000
});

test("longueur imposee pour un profil : la liste ne s'applique pas a lui", () => {
  const p = pieces([[900, 3]]).map((x) => ({ ...x, profil: "Tige" }));
  const r = optimiserParProfil(p, { Tige: 1000 }, { ...base, longueurBarreDefaut: 6000, longueursDisponibles: [2000, 3000] });
  expect(r.profils[0].longueurBarre).toBe(1000);
  expect(r.profils[0].comparaison).toBeUndefined();
});

test("piece trop longue : jugee sur la plus grande longueur de la liste", () => {
  const opts = { longueurBarreDefaut: 500, margeSecurite: 0, longueursDisponibles: [1000, 3000] };
  expect(piecesTropLongues(pieces([[2500, 1]]), {}, opts)).toEqual([]);
  expect(piecesTropLongues(pieces([[3500, 1]]), {}, opts).length).toBe(1);
});

test("melange : 3,4 m de pieces -> une 3000 + une 1000 plutot que 2 x 2000 ou 2 x 3000", () => {
  // 4 x 850 = 3400 + traits : seule : 2 x 2000 = 4000 ; melange 3000 + 1000 = 4000 -> pas mieux, donc seule retenue
  const r1 = optimiserParProfil(pieces([[850, 4]]), {}, { ...base, longueurBarreDefaut: 6000, longueursDisponibles: [1000, 2000, 3000] });
  expect(r1.profils[0].comparaison.some((c) => c.longueur === 0)).toBe(false);
  // 3 x 1450 + 1 x 450 = 4800 : 2 x 3000 = 6000 ; 2000+3000 = 5000 ; melange 3000 (2 x 1450) + 2000 (1450+450) = 5000 -> melange
  const r = optimiserParProfil(pieces([[1450, 3], [450, 1]]), {}, { ...base, longueurBarreDefaut: 6000, longueursDisponibles: [1000, 2000, 3000] });
  const rp = r.profils[0];
  // 1450 x 3 + 450 : seule 6000 mm ; en melangeant 3000 + 2000 = 5000 mm
  expect(rp.comparaison.find((c) => c.longueur === 0)).toMatchObject({ detail: "1 × 3000 + 1 × 2000", total: 5000, retenue: true });
  expect(lignesCommande(r, 6000).map((l) => [l.nb, l.longueurBarre])).toEqual([[1, 3000], [1, 2000]]);
  const achetes = rp.resultat.barres.reduce((s, b) => s + b.longueurBrute, 0);
  const seules = rp.comparaison.filter((c) => c.longueur > 0 && c.total !== null).map((c) => c.total);
  expect(achetes).toBeLessThanOrEqual(Math.min(...seules));
  const lignes = lignesCommande(r, 6000);
  expect(lignes.reduce((s, l) => s + l.nb * l.longueurBarre, 0)).toBe(achetes);
  // chaque barre reste coherente : pieces + traits + chute = barre utile
  for (const b of rp.resultat.barres) {
    const n = b.coupes.length;
    expect(b.longueurUtilisee + b.longueurTraitsScie + b.chute).toBeCloseTo(b.longueurBarre, 6);
    expect(b.longueurUtilisee + (n - 1) * 3).toBeLessThanOrEqual(b.longueurBarre + 1e-9);
  }
});

test("500 tiges de 450 (1000/2000/3000) : le melange donne 84 barres pour 250 000 mm, quel que soit le critere", () => {
  const p = pieces([[450, 500]]);
  const o = { ...base, longueurBarreDefaut: 6000, longueursDisponibles: [1000, 2000, 3000] };
  for (const critereLongueur of ["matiere", "barres"]) {
    const r = optimiserParProfil(p, {}, { ...o, critereLongueur });
    expect(r.nbBarresDefaut).toBe(84);
    expect(lignesCommande(r, 6000).map((l) => [l.nb, l.longueurBarre])).toEqual([[83, 3000], [1, 1000]]);
  }
});

test("critere : moins de matiere (2 x 2500) ou moins de barres (1 x 6000)", () => {
  const p = pieces([[450, 7]]);
  const o = { ...base, longueurBarreDefaut: 6000, longueursDisponibles: [2500, 6000] };
  const m = optimiserParProfil(p, {}, { ...o, critereLongueur: "matiere" });
  expect([m.nbBarresDefaut, m.longueurTotale]).toEqual([2, 5000]);
  const b = optimiserParProfil(p, {}, { ...o, critereLongueur: "barres" });
  expect([b.nbBarresDefaut, b.longueurTotale]).toEqual([1, 6000]);
});

test("sans melange : une seule longueur par profil", () => {
  const p = pieces([[1450, 3], [450, 1]]);
  const o = { ...base, longueurBarreDefaut: 6000, longueursDisponibles: [1000, 2000, 3000] };
  const avec = optimiserParProfil(p, {}, o);
  expect(lignesCommande(avec, 6000).length).toBe(2);
  const sans = optimiserParProfil(p, {}, { ...o, melangerLongueurs: false });
  expect(lignesCommande(sans, 6000).length).toBe(1);
  expect(sans.profils[0].comparaison.some((c) => c.longueur === 0)).toBe(false);
});
