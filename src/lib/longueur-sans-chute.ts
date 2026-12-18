export interface PisteSansChute {
  /** Pieces par barre avec la longueur actuelle. */
  n: number;
  /** Longueur de piece qui remplit la barre sans chute (mm, au dixieme inferieur). */
  longueur: number;
  /** Chute actuelle par barre pleine (mm). */
  chuteActuelle: number;
}

/**
 * Aide « zero chute » : combien de pieces de longueur `piece` tiennent dans une barre utile `barreUtile`
 * (traits de scie entre les pieces compris), et quelle longueur de piece remplirait exactement la barre.
 * Renvoie null si la piste ne gagne rien (moins de 1 mm) ou si la piece ne tient pas.
 */
export function longueurSansChute(barreUtile: number, piece: number, trait: number): PisteSansChute | null {
  if (!(barreUtile > 0) || !(piece > 0)) return null;
  const ts = Math.max(0, trait);
  const n = Math.floor((barreUtile + ts + 1e-9) / (piece + ts));
  if (n < 1) return null;
  const longueur = Math.floor(((barreUtile - (n - 1) * ts) / n) * 10 + 1e-9) / 10;
  // Reste apres les pieces et les traits entre elles ; s'il en reste, une derniere coupe (un trait de plus) separe la chute
  const reste = barreUtile - n * piece - (n - 1) * ts;
  const chuteActuelle = reste > 1e-9 ? Math.max(0, reste - ts) : 0;
  if (longueur - piece < 1) return null;
  return { n, longueur, chuteActuelle };
}
