import type { Piece } from "./optimizer";

export type ColonneTri = "nom" | "longueur" | "quantite";
export type SensTri = "desc" | "asc";

const vide = (p: Piece, c: ColonneTri) => (c === "nom" ? p.nom.trim() === "" : !(p[c] > 0));
const comparer = (a: Piece, b: Piece, c: ColonneTri) =>
  c === "nom" ? a.nom.localeCompare(b.nom, "fr", { numeric: true, sensitivity: "base" }) : a[c] - b[c];

/** Trie la liste sur une colonne (les lignes vides restent a la fin). Tri stable : a egalite, l'ordre precedent est garde. */
export function trierPieces(liste: Piece[], col: ColonneTri, sens: SensTri): Piece[] {
  const dir = sens === "desc" ? -1 : 1;
  return [...liste].sort((a, b) => Number(vide(a, col)) - Number(vide(b, col)) || (vide(a, col) ? 0 : dir * comparer(a, b, col)));
}

/** Sens dans lequel la liste est deja triee sur cette colonne (null si elle ne l'est pas, ou si le tri ne change rien). */
export function sensDeTri(liste: Piece[], col: ColonneTri): SensTri | null {
  const l = liste.filter((p) => !vide(p, col));
  if (l.length < 2) return null;
  const paires = l.slice(1).map((p, i) => comparer(l[i]!, p, col));
  if (paires.every((d) => d >= 0) && paires.some((d) => d > 0)) return "desc";
  if (paires.every((d) => d <= 0) && paires.some((d) => d < 0)) return "asc";
  return null;
}
