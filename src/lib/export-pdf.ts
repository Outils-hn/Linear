import { formatNombre as fmt } from "./format-number";
import { bilanMatiere } from "./material-summary";
import { lireStatutMatiere, libelleStatutMatiere, detailsCommande, type StatutMatiere } from "./material-status";
import { jsPDF } from "jspdf";
import { installerPolicesPDF } from "./pdf-fonts";
import { themeRgb } from "./visual-theme";
import { tableauAtelier as autoTable } from "./pdf-table";
import { dessinBarrePDF } from "./bar-svg-pdf";
import { grouperBarresIdentiques, libelleGroupe } from "./bar-drawing";
export { grouperBarresIdentiques, libelleGroupe } from "./bar-drawing";
export type { GroupeBarres } from "./bar-drawing";
import type {
  Piece,
  Strategie,
  BarreOptimisee,
  StockBarre,
  PositionMarge,
} from "./optimizer";
import { POSITION_MARGE_LABELS } from "./optimizer";
import { hexColorForPieceId } from "./piece-colors";
import { libelleProfil, lignesCommande, longueurDuStock, nomProfil, texteStock, type ResultatMulti } from "./multi-profil";
import { chutesAConserver } from "./chutes";
import { lignesReperes, seuilsDesProfils, METHODES_COUPE, RAPPEL_RUBAN, type MethodeCoupe } from "./cut-method";
import { optionsChutesDefaut, choixBarre, choixChute, chutesOrdonnees, chutesSelectionnees, type OptionsChutesPDF } from "./offcut-settings";
import { ajouterEtiquettes } from "./offcut-labels-pdf";

const STRATEGIE_LABELS: Record<Strategie, string> = {
  "min-barres": "Minimum de barres",
  "priorite-stock": "Chutes disponibles d'abord",
};

export interface InfosProjet {
  chantier?: string;
  numeroTache?: string;
  client?: string;
  date?: string;
}

export interface OptionsExportPDF {
  longueurBarreBrute: number;
  longueurBarreUtile: number;
  margeSecurite: number;
  positionMarge?: PositionMarge;
  traitScie: number;
  strategie: Strategie;
  stock?: StockBarre[];
  longueursProfils?: Record<string, number>;
  infos: InfosProjet;
  verification?: { ok: boolean; problemes: string[] };
  chutesPDF?: OptionsChutesPDF;
  methodeCoupe?: MethodeCoupe;
  statutMatiere?: StatutMatiere;
  /** Tri choisi a l'ecran sur la liste des pieces : le recapitulatif garde alors l'ordre de la liste. */
  ordreListe?: boolean;
}

export interface GroupeCoupe {
  pieceId: string;
  nom: string;
  longueur: number;
  quantite: number;
  largeurMm: number;
}

export function calculerReperes(
  coupes: BarreOptimisee["coupes"],
  traitScie: number,
  margeDebut = 0,
): number[] {
  const reperes: number[] = [];
  let pos = margeDebut;
  coupes.forEach((c, i) => {
    if (i > 0 && traitScie > 0) pos += traitScie;
    pos += c.longueur;
    reperes.push(pos);
  });
  return reperes;
}

export function grouperCoupesConsecutives(
  coupes: BarreOptimisee["coupes"],
  traitScie: number,
  margeDebut = 0,
): (GroupeCoupe & { reperes: number[] })[] {
  const groupes: (GroupeCoupe & { reperes: number[] })[] = [];
  const reperesAll = calculerReperes(coupes, traitScie, margeDebut);
  coupes.forEach((c, idx) => {
    const last = groupes[groupes.length - 1];
    if (last && last.pieceId === c.pieceId && last.longueur === c.longueur) {
      last.quantite += 1;
      last.largeurMm += (traitScie > 0 ? traitScie : 0) + c.longueur;
      last.reperes.push(reperesAll[idx]);
    } else {
      groupes.push({
        pieceId: c.pieceId,
        nom: c.nom,
        longueur: c.longueur,
        quantite: 1,
        largeurMm: c.longueur,
        reperes: [reperesAll[idx]],
      });
    }
  });
  return groupes;
}

export async function exporterPDF(
  resultat: ResultatMulti,
  pieces: Piece[],
  options: OptionsExportPDF,
) {
  const {
    longueurBarreBrute,
    longueurBarreUtile,
    margeSecurite,
    traitScie,
    strategie,
    stock,
    infos,
  } = options;
  const { svg2pdf } = await import("svg2pdf.js");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  await installerPolicesPDF(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const pieceIds = pieces.map((p) => p.id);
  const matiere = bilanMatiere(resultat);
  const chutesPDF = options.chutesPDF ?? optionsChutesDefaut();
  const sansTypes = chutesPDF.mode === "none";
  const consigne = chutesPDF.mode === "instruction";

  // En-tete commun aux PDF de la famille (comme Check) : nom de l'appli en petites capitales espacees, date a droite
  const ink = themeRgb("pdf-heading"), gris = themeRgb("pdf-muted");
  const dateSrc = infos.date ? new Date(infos.date) : new Date();
  const date = (isNaN(dateSrc.getTime()) ? new Date() : dateSrc).toLocaleDateString("fr-CH", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  doc.setFont("PlexSans", "bold"); doc.setFontSize(8); doc.setTextColor(...gris);
  doc.text("LINEAR", margin, 13.4, { charSpace: 0.5 });
  doc.setFont("PlexSans", "normal");
  doc.text(`Fiche de débit · ${date}`, pageWidth - margin, 13.4, { align: "right" });
  const chantier = infos.chantier?.trim() || "—";
  const numTache = infos.numeroTache?.trim() || "—";
  const clientStr = infos.client?.trim();
  doc.setTextColor(...ink); doc.setFont("PlexSans", "bold"); doc.setFontSize(22);
  doc.text(chantier, margin, 30, { maxWidth: pageWidth - 2 * margin });
  const champs: [string, string][] = [["TÂCHE", numTache], ["CLIENT", clientStr || "—"]];
  const largeurChamp = (pageWidth - 2 * margin) / 4;
  champs.forEach(([l, v], i) => {
    doc.setFont("PlexSans", "normal"); doc.setFontSize(6.5); doc.setTextColor(...gris);
    doc.text(l, margin + i * largeurChamp, 38, { charSpace: 0.25 });
    doc.setFont("PlexSans", "bold"); doc.setFontSize(9.5); doc.setTextColor(...ink);
    doc.text(v, margin + i * largeurChamp, 43, { maxWidth: largeurChamp - 3 });
  });
  doc.setDrawColor(...ink); doc.setLineWidth(0.4); doc.line(margin, 47, pageWidth - margin, 47);

  doc.setTextColor(...themeRgb("piece-ink"));
  let y = 56;

  doc.setFontSize(11);
  doc.setFont("PlexSans", "bold");
  doc.text("Paramètres", margin, y);
  y += 5;
  doc.setFont("PlexSans", "normal");
  doc.setFontSize(9);
  const compare = resultat.profils.find((rp) => rp.comparaison)?.comparaison;
  const ligneLongueur = compare
    ? `Barres comparées : ${compare.map((c) => fmt(c.longueur)).join(" / ")} mm (celle qui fait acheter le moins de matière est retenue)`
    : margeSecurite > 0
      ? `Barre de base : ${fmt(longueurBarreBrute)} mm (calculé sur ${fmt(longueurBarreUtile)} mm après marge)`
      : `Barre de base : ${fmt(longueurBarreBrute)} mm`;
  doc.text(ligneLongueur, margin, y);
  y += 4;
  doc.text(`Trait de scie : ${fmt(traitScie)} mm`, margin, y);
  y += 4;
  if (margeSecurite > 0) {
    doc.text(`Marge de rafraîchissement / sécurité : ${fmt(margeSecurite)} mm — ${POSITION_MARGE_LABELS[options.positionMarge ?? "debut"]}`, margin, y);
    y += 4;
  }
  doc.text(`Stratégie : ${STRATEGIE_LABELS[strategie]}`, margin, y);
  y += 4;
  const methodeCoupe: MethodeCoupe = options.methodeCoupe ?? "butee";
  doc.text(`Méthode de coupe à l’atelier : ${METHODES_COUPE[methodeCoupe]}`, margin, y);
  y += 4;
  const seuils = seuilsDesProfils(resultat.profils);
  const seuilTexte = (liste: typeof seuils) => new Set(liste.map(s => s.seuil)).size <= 1
    ? `${fmt(liste[0]?.seuil ?? 0)} mm`
    : liste.map(s => `${libelleProfil(s.profil)} ${fmt(s.seuil)} mm`).join(" · ");
  if (seuils.length) {
    for (const ligne of doc.splitTextToSize(`Chute réutilisable à partir de : ${seuilTexte(seuils)}`, pageWidth - 2 * margin) as string[]) { doc.text(ligne, margin, y); y += 4; }
  }

  if (strategie === "priorite-stock" && stock && stock.length > 0) {
    const stockValide = stock.filter((s) => s.longueur > 0 && s.quantite > 0);
    if (stockValide.length > 0) {
      doc.setFont("PlexSans", "bold");
      doc.text("Chutes et barres disponibles :", margin, y);
      y += 4;
      doc.setFont("PlexSans", "normal");
      for (const s of stockValide) {
        const suffixe = s.appliquerMarge === false ? " (sans marge)" : "";
        doc.text(`• ${fmt(s.quantite)} × ${fmt(s.longueur)} mm${suffixe}`, margin + 4, y);
        y += 4;
      }
      doc.setFont("PlexSans", "bold");
      doc.text(
        `Utilisées : ${fmt(resultat.nbBarresStock)} chute(s) ou barre(s) disponible(s) + ${fmt(resultat.nbBarresDefaut)} barre(s) de base`,
        margin,
        y,
      );
      y += 4;
      doc.setFont("PlexSans", "normal");
    }
  }
  y += 4;

  doc.setFontSize(11);
  doc.setFont("PlexSans", "bold");
  doc.text("Synthèse du projet", margin, y);
  y += 3;
  // Bandeau des informations essentielles — mise en valeur par taille et gras (lisible en noir et blanc).
  const statutMatiere = lireStatutMatiere(options.statutMatiere);
  const itemsBandeau: { label: string; valeur: string; sousTitre?: string }[] =
    lignesCommande(resultat, longueurBarreBrute).map((l) => ({
      label: `${libelleStatutMatiere(statutMatiere)}${l.profil ? ` · ${l.profil}` : ""} : `,
      valeur: `${fmt(l.nb)} x ${fmt(l.longueurBarre)} mm`,
      sousTitre: [detailsCommande(statutMatiere), texteStock(l.stock)].filter(Boolean).join(" — "),
    }));
  const dernier = itemsBandeau.at(-1);
  if (dernier) dernier.sousTitre = [dernier.sousTitre, `${fmt(resultat.longueurTotale)} mm au total`].filter(Boolean).join(" — ");
  itemsBandeau.push({ label: "Rendement : ", valeur: `${fmt(resultat.rendement, 1)} %`, sousTitre: `${fmt(resultat.longueurUtile)} mm de pièces / ${fmt(resultat.longueurTotale)} mm ${resultat.nbBarresStock > 0 ? `de barres (dont ${fmt(longueurDuStock(resultat))} mm du stock)` : "achetés"}` });
  const largeurBandeau = pageWidth - 2 * margin - 10;
  const lignesBandeau = itemsBandeau.map(item => {
    doc.setFont("PlexSans", "bold"); doc.setFontSize(18);
    const label = doc.splitTextToSize(item.label.trim(), largeurBandeau) as string[];
    const ensemble = doc.getTextWidth(item.label + item.valeur) <= largeurBandeau;
    doc.setFont("PlexSans", "normal"); doc.setFontSize(8);
    const sousTitre = item.sousTitre ? doc.splitTextToSize(item.sousTitre, largeurBandeau) as string[] : [];
    return { item, label, ensemble, sousTitre, hauteur: (ensemble ? 1 : label.length + 1) * 8 + sousTitre.length * 4 + 4 };
  });
  const hauteurBandeau = lignesBandeau.reduce((s, l) => s + l.hauteur, 0) + 7;
  if (y + hauteurBandeau > pageHeight - margin) { doc.addPage(); y = margin; }
  doc.setFontSize(18);
  doc.setFont("PlexSans", "bold");
  // Bandeau sans cadre : un filet noir au-dessus, les chiffres en noir
  doc.setDrawColor(...themeRgb("pdf-heading"));
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  let yBandeau = y + 4 + 6.5;
  for (const { item, label, ensemble, sousTitre } of lignesBandeau) {
    // Etiquette discrete (gris, plus petite), valeur en grand et en noir
    doc.setFont("PlexSans", "normal"); doc.setFontSize(12);
    doc.setTextColor(...themeRgb("pdf-muted"));
    if (ensemble) doc.text(item.label, margin, yBandeau);
    else { doc.text(label, margin, yBandeau, { lineHeightFactor: 1.26 }); yBandeau += label.length * 8; }
    const decalage = ensemble ? doc.getTextWidth(item.label) : 0;
    doc.setFont("PlexSans", "bold"); doc.setFontSize(18);
    doc.setTextColor(...themeRgb("pdf-heading"));
    doc.text(item.valeur, margin + decalage, yBandeau);
    yBandeau += 5;
    doc.setFont("PlexSans", "normal"); doc.setFontSize(8); doc.setTextColor(...themeRgb("pdf-muted"));
    for (const ligne of sousTitre) { doc.text(ligne, margin, yBandeau); yBandeau += 4; }
    yBandeau += 7;
  }
  doc.setTextColor(...themeRgb("piece-ink"));
  y += hauteurBandeau + 7;
  if (!sansTypes) {
  // Deux chiffres cles cote a cote, sans cadre (style Epure, comme Format) :
  // filet fin en haut, pastille de couleur + etiquette grise, valeur en grand, explication.
  const cartes: [string, string, string, string][] = [
    ["CHUTES RÉUTILISABLES", `${fmt(resultat.longueurChutesReutilisables)} mm · ${fmt(matiere.parts[1].affiche, 1)} %`, "Réutilisables si besoin", "warning"],
    ["PERTE DÉFINITIVE", `${fmt(matiere.perte)} mm · ${fmt(matiere.parts[2].affiche, 1)} %`, "Matière réellement jetée", "hatch"],
  ];
  const ecart = 8, largeurCarte = (pageWidth - 2 * margin - ecart) / 2;
  cartes.forEach(([libelle, valeur, aide, couleur], k) => {
    const xc = margin + k * (largeurCarte + ecart);
    doc.setDrawColor(...themeRgb("hatch")); doc.setLineWidth(0.3); doc.line(xc, y, xc + largeurCarte, y);
    doc.setFillColor(...themeRgb(couleur)); doc.rect(xc, y + 3, 2, 2, "F");
    doc.setFont("PlexSans", "normal"); doc.setFontSize(6.5); doc.setTextColor(...themeRgb("pdf-muted"));
    doc.text(libelle, xc + 3.5, y + 4.8, { charSpace: 0.25 });
    doc.setFont("PlexSans", "bold"); doc.setFontSize(13); doc.setTextColor(...themeRgb("pdf-heading"));
    doc.text(valeur, xc, y + 11.5);
    doc.setFont("PlexSans", "normal"); doc.setFontSize(7); doc.setTextColor(...themeRgb("pdf-muted"));
    doc.text(aide, xc, y + 15.5);
  });
  doc.setTextColor(...themeRgb("piece-ink"));
  y += 23;
  }
  doc.setFont("PlexSans", "normal");
  doc.setFontSize(9);
  const bilan = `${fmt(resultat.longueurTotale)} mm = ${fmt(resultat.longueurUtile)} pièces + ${fmt(resultat.longueurTraitsScie)} traits de scie (${matiere.libelleCoupes}) + ${fmt(resultat.longueurMarges)} marges + ${fmt(resultat.longueurChutes)} chutes`;
  const lignesBilan = doc.splitTextToSize(bilan, pageWidth - 2 * margin);
  doc.text(lignesBilan, margin, y);
  y += lignesBilan.length * 4 + 2;
  if (!sansTypes) {
  doc.text("Perte définitive : matière réellement jetée (déchets + traits de scie + marges)", margin, y);
  y += 5;
  const lignesRepartition = doc.splitTextToSize(matiere.repartition, pageWidth - 2 * margin);
  doc.text(lignesRepartition, margin, y);
  y += lignesRepartition.length * 4;
  let xPart = margin;
  for (const [i, part] of matiere.parts.entries()) {
    const largeur = (pageWidth - 2 * margin) * part.pourcentage / 100;
    doc.setFillColor(...themeRgb(["pdf-heading", "warning", "hatch"][i]));
    doc.rect(xPart, y, Math.max(0, largeur - 0.5), 1.6, "F");
    xPart += largeur;
  }
  y += 8;
  }
  const verif = options.verification;
  if (verif && !verif.ok) {
    doc.setFont("PlexSans", "normal");
    doc.setTextColor(...themeRgb("pdf-error"));
    for (const pb of verif.problemes) {
      const l = doc.splitTextToSize(`• ${pb}`, pageWidth - 2 * margin);
      doc.text(l, margin, y);
      y += l.length * 4;
    }
    doc.setTextColor(...themeRgb("piece-ink"));
    y += 2;
  }
  y += 2;

  if (resultat.profils.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [["Profilé", "Longueur de barre", "Sous-total barres", "Rendement", "Chutes"]],
      body: resultat.profils.map((rp) => [
        libelleProfil(rp.profil),
        `${fmt(rp.longueurBarre)} mm`,
        `${fmt(rp.resultat.nbBarres)}`,
        `${fmt(rp.resultat.rendement, 1)} %`,
        `${fmt(rp.resultat.longueurChutes)} mm`,
      ]),
      foot: [["Total", "", `${fmt(resultat.nbBarres)}`, `${fmt(resultat.rendement, 1)} %`, `${fmt(resultat.longueurChutes)} mm`]],
      theme: "grid",
      styles: { fontSize: 9, halign: "right" },
      headStyles: { fillColor: themeRgb("pdf-table-head"), textColor: themeRgb("pdf-heading"), fontStyle: "bold" },
      footStyles: { fillColor: themeRgb("pdf-total-row"), textColor: themeRgb("pdf-heading"), fontStyle: "bold" },
      columnStyles: { 0: { halign: "left" } },
      margin: { left: margin, right: margin },
    });
    // @ts-expect-error lastAutoTable
    y = doc.lastAutoTable.finalY + 6;
  }

  // ---- Chutes à conserver ----
  const toutesChutes = chutesAConserver(resultat);
  const chutesProfils = chutesOrdonnees(consigne ? chutesSelectionnees(toutesChutes, chutesPDF) : toutesChutes, chutesPDF);
  // Pieces demandees : dans l'ordre choisi a l'ecran (tri par colonne) ; sinon par profil puis longueurs decroissantes
  const piecesValides = pieces.filter((p) => p.quantite > 0 && p.longueur > 0);
  if (!options.ordreListe) piecesValides.sort((p, q) => (p.profil ?? "").localeCompare(q.profil ?? "", "fr") || q.longueur - p.longueur);

  // Chutes et recapitulatif cote a cote, sur une seule page, quand ils tiennent (sinon tableaux l'un sous l'autre ci-dessous)
  let faitCoteACote = false;
  if (!sansTypes && !consigne && chutesProfils.length > 0 && piecesValides.length > 0) {
    const gap = 6;
    const largeurCol = (pageWidth - 2 * margin - gap) / 2;
    const avecRepere = piecesValides.some((p) => p.nom.trim() !== "");
    // Un seul profil : on l'ecrit une fois sous les titres plutot que sur chaque ligne
    const libelleRecap = (p: Piece) => (p.profil ?? "").trim() || "—";
    const unSeulProfil = chutesProfils.length === 1 && new Set(piecesValides.map(libelleRecap)).size === 1;
    const nbG = chutesProfils.reduce((n, g) => n + g.lignes.length + 1, 0);
    const nbD = piecesValides.length + 1;
    const hauteur = 14 + (Math.max(nbG, nbD) + 1) * 5.4 + 8; // titres + en-tete + lignes (+ marge pour les retours a la ligne)
    if (hauteur <= pageHeight - 2 * margin) {
      if (y + hauteur > pageHeight - margin) { doc.addPage(); y = margin; }
      const debutY = y;
      const compact = { fontSize: 8.5, cellPadding: { top: 1.3, bottom: 1.3, left: 2, right: 2 }, minCellHeight: 5.5 };
      const finTableau = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
      doc.setFontSize(11);
      doc.setFont("PlexSans", "bold");
      doc.setTextColor(...themeRgb("piece-ink"));
      doc.text("Chutes conservables", margin, y);
      doc.text("Récapitulatif des pièces demandées", margin + largeurCol + gap, y);
      {
        const concernes = seuils.filter(s => chutesProfils.some(g => g.profil === nomProfil(s.profil)));
        doc.setFont("PlexSans", "normal"); doc.setFontSize(8);
        doc.text(`À titre indicatif : chutes de ${seuilTexte(concernes.length ? concernes : seuils)} et plus`, margin, y + 5);
        if (unSeulProfil) doc.text(libelleProfil(chutesProfils[0]!.profil), margin + largeurCol + gap, y + 5);
      }
      const tete = {
        fillColor: themeRgb("pdf-table-head"),
        textColor: themeRgb("pdf-heading"),
        fontStyle: "bold" as const,
      };
      const texteCellule = (c: unknown) => (typeof c === "string" ? c : String((c as { content?: string } | undefined)?.content ?? ""));
      // Tableau de gauche : chutes
      autoTable(doc, {
        startY: debutY + 8,
        head: [[...(unSeulProfil ? [] : ["Profilé"]), "Longueur (mm)", "Qté", "Barres d’origine"]],
        body: chutesProfils.flatMap((g) => [
          ...g.lignes.map((l) => [...(unSeulProfil ? [] : [libelleProfil(g.profil)]), fmt(l.longueur), fmt(l.quantite), l.origine]),
          unSeulProfil
            ? [{ content: `Total réutilisable : ${fmt(g.totalMm / 1000, 2)} m`, colSpan: 3 }]
            : [`Total ${libelleProfil(g.profil)}`, { content: `${fmt(g.totalMm / 1000, 2)} m`, colSpan: 3 }],
        ]),
        theme: "grid",
        styles: compact,
        headStyles: tete,
        columnStyles: unSeulProfil
          ? { 0: { halign: "right", cellWidth: 30 }, 1: { halign: "right", cellWidth: 14 }, 2: { halign: "left" } }
          : { 0: { halign: "left" }, 1: { halign: "right", cellWidth: 30 }, 2: { halign: "right", cellWidth: 12 }, 3: { halign: "left", cellWidth: 28 } },
        didParseCell: (data) => {
          if (data.section === "body" && texteCellule((data.row.raw as unknown[])[0]).startsWith("Total")) data.cell.styles.fontStyle = "bold";
        },
        tableWidth: largeurCol,
        margin: { left: margin },
      });
      const finG = finTableau();
      // Tableau de droite : pieces demandees
      const totalPieces = piecesValides.reduce((s, p) => s + p.quantite, 0);
      const colonnes: { tete: string; valeur: (p: Piece) => string; style: { halign: "left" | "right"; cellWidth?: number } }[] = [
        ...(avecRepere ? [{ tete: "Repère", valeur: (p: Piece) => p.nom, style: { halign: "left" as const, ...(unSeulProfil ? {} : { cellWidth: 18 }) } }] : []),
        ...(unSeulProfil ? [] : [{ tete: "Profilé", valeur: libelleRecap, style: { halign: "left" as const } }]),
        { tete: unSeulProfil ? "Longueur (mm)" : "Long. (mm)", valeur: (p: Piece) => fmt(p.longueur), style: { halign: "right" as const, ...(avecRepere || !unSeulProfil ? { cellWidth: unSeulProfil ? 30 : 22 } : {}) } },
        { tete: "Qté requise", valeur: (p: Piece) => fmt(p.quantite), style: { halign: "right" as const, cellWidth: unSeulProfil ? 26 : 22 } },
      ];
      autoTable(doc, {
        startY: debutY + 8,
        head: [colonnes.map((c) => c.tete)],
        body: piecesValides.map((p) => colonnes.map((c) => c.valeur(p))),
        foot: [["Total", ...Array.from({ length: colonnes.length - 2 }, () => ""), fmt(totalPieces)]],
        theme: "grid",
        styles: { ...compact, lineColor: themeRgb("hatch"), lineWidth: 0.1 },
        headStyles: { ...tete, lineColor: themeRgb("hatch"), lineWidth: 0.1 },
        footStyles: { fillColor: themeRgb("pdf-table-stripe"), textColor: themeRgb("pdf-heading"), fontStyle: "bold" },
        columnStyles: Object.fromEntries(colonnes.map((c, k) => [k, c.style])),
        tableWidth: largeurCol,
        margin: { left: margin + largeurCol + gap },
      });
      y = Math.max(finG, finTableau()) + 8;
      faitCoteACote = true;
    }
  }

  if (!faitCoteACote && !sansTypes && chutesProfils.length > 0) {
    if (y + 25 > pageHeight - margin) { doc.addPage(); y = margin; }
    doc.setFontSize(11);
    doc.setFont("PlexSans", "bold");
    doc.setTextColor(...themeRgb("piece-ink"));
    doc.text(consigne ? "Chutes à conserver" : "Chutes conservables", margin, y);
    y += 3;
    {
      const concernes = seuils.filter(s => chutesProfils.some(g => g.profil === nomProfil(s.profil)));
      doc.setFont("PlexSans", "normal"); doc.setFontSize(8);
      doc.text(`À titre indicatif : chutes de ${seuilTexte(concernes.length ? concernes : seuils)} et plus`, margin, y + 2);
      y += 7;
    }
    autoTable(doc, {
      startY: y,
      head: [["Profilé", "Longueur (mm)", "Quantité", "Barres d’origine", ...(consigne ? ["Note"] : [])]],
      body: chutesProfils.flatMap((g) => [
        ...g.lignes.map((l) => [libelleProfil(g.profil), fmt(l.longueur), fmt(l.quantite), l.origine, ...(consigne ? [choixChute(chutesPDF, l).note] : [])]),
        [`Total ${libelleProfil(g.profil)}`, `${fmt(g.totalMm / 1000, 2)} m linéaires réutilisables`, "", "", ...(consigne ? [""] : [])],
      ]),
      theme: "grid",
      styles: { fontSize: 9 },
      headStyles: { fillColor: themeRgb("pdf-table-head"), textColor: themeRgb("pdf-heading"), fontStyle: "bold" },
      columnStyles: { 0: { halign: "left" }, 1: { halign: "right", cellWidth: consigne ? 30 : 44 }, 2: { halign: "right", cellWidth: 20 }, 3: { halign: "left" }, ...(consigne ? { 4: { halign: "left" as const, cellWidth: 55 } } : {}) },
      didParseCell: (data) => {
        if (data.section === "body" && String(data.row.raw && (data.row.raw as string[])[0]).startsWith("Total ")) {
          data.cell.styles.fontStyle = "bold";
          if (data.column.index === 1) {
            doc.setFont("PlexSans", "bold"); doc.setFontSize(9);
            const disponible = (consigne ? 30 : 44) - 4;
            const complet = String((data.row.raw as string[])[1]);
            const texte = doc.getTextWidth(complet) <= disponible ? complet : complet.replace("m linéaires réutilisables", "m réutilisables");
            data.cell.text = [texte];
            data.cell.styles.fontSize = Math.min(9, 9 * disponible / Math.max(doc.getTextWidth(texte), 1));
          }
        }
      },
      margin: { left: margin, right: margin },
    });
    // @ts-expect-error lastAutoTable
    y = doc.lastAutoTable.finalY + 6;
  }

  // ---- Récapitulatif des pièces demandées ----
  if (!faitCoteACote && piecesValides.length > 0) {
    // Keep the section title with the header and at least three table rows.
    if (y + 12 + Math.min(piecesValides.length + 1, 4) * 9 > pageHeight - margin) { doc.addPage(); y = margin; }
    doc.setFontSize(11);
    doc.setFont("PlexSans", "bold");
    doc.setTextColor(...themeRgb("piece-ink"));
    doc.text("Récapitulatif des pièces demandées", margin, y);
    y += 3;
    const totalPieces = piecesValides.reduce((s, p) => s + p.quantite, 0);
    autoTable(doc, {
      startY: y,
      head: [["Repère", "Profilé", "Longueur (mm)", "Quantité requise"]],
      body: piecesValides.map((p) => [p.nom, (p.profil ?? "").trim() || "—", `${fmt(p.longueur)}`, `${fmt(p.quantite)}`]),
      foot: [["Total", "", "", `${fmt(totalPieces)}`]],
      theme: "grid",
      styles: { fontSize: 9, lineColor: themeRgb("hatch"), lineWidth: 0.1 },
      headStyles: {
        fillColor: themeRgb("pdf-table-head"),
        textColor: themeRgb("pdf-heading"),
        fontStyle: "bold",
        lineColor: themeRgb("hatch"),
        lineWidth: 0.1,
        halign: "center",
      },
      footStyles: {
        fillColor: themeRgb("pdf-table-stripe"),
        textColor: themeRgb("pdf-heading"),
        fontStyle: "bold",
        halign: "center",
      },
      columnStyles: {
        0: { cellWidth: "auto", halign: "left" },
        1: { cellWidth: 36, halign: "left" },
        2: { cellWidth: 30, halign: "right" },
        3: { cellWidth: 30, halign: "right" },
      },
      margin: { left: margin, right: margin },
    });
    // @ts-expect-error lastAutoTable
    y = doc.lastAutoTable.finalY + 10;
  }


  for (const rp of resultat.profils) {
  const groupes = grouperBarresIdentiques(rp.resultat.barres);
  const premiere = groupes[0]?.reference;
  const hauteurPremierGroupe = premiere
    ? Math.min(70 + grouperCoupesConsecutives(premiere.coupes, traitScie).length * 10 + Math.max(0, dessinBarrePDF(doc, premiere, traitScie, pieceIds, pageWidth - 2 * margin).hauteur - 20), pageHeight - 2 * margin - 9)
    : 0;
  if (y + 9 + hauteurPremierGroupe > pageHeight - margin) {
    doc.addPage();
    y = margin;
  }
  // Titre de profile : texte noir et filet dessous (plus de bandeau plein)
  doc.setDrawColor(...themeRgb("pdf-heading")); doc.setLineWidth(0.4);
  doc.line(margin, y + 2.5, pageWidth - margin, y + 2.5);
  doc.setTextColor(...themeRgb("pdf-heading"));
  doc.setFont("PlexSans", "bold");
  doc.setFontSize(11);
   doc.text(`PROFILÉ : ${libelleProfil(rp.profil).toUpperCase()}`, margin + 2, y);
  doc.text(`Barre ${fmt(rp.longueurBarre)} mm  ·  Sous-total : ${fmt(rp.resultat.nbBarres)} barre(s)`, pageWidth - margin - 2, y, { align: "right" });
  y += 9;

  for (const g of groupes) {
    const barre = g.reference;
    const qte = g.barres.length;

    const nbGroupes = grouperCoupesConsecutives(barre.coupes, traitScie).length;
    const choix = choixBarre(chutesPDF, barre);
    const aConserver = consigne && barre.chuteReutilisable && choix.conserver;
    const dessin = dessinBarrePDF(doc, barre, traitScie, pieceIds, pageWidth - 2 * margin, aConserver, sansTypes, methodeCoupe);
    doc.setFont("PlexSans", "bold"); doc.setFontSize(9);
    const consigneLignes: string[] = aConserver ? doc.splitTextToSize(`À CONSERVER - NE PAS JETER${choix.note.trim() ? ` — ${choix.note.trim()}` : ""}`, pageWidth - 2 * margin) : [];
    // Long tables must span pages; keep the profile heading with its first drawing.
    const hauteurEstimee = Math.min(70 + nbGroupes * 10 + Math.max(0, dessin.hauteur - 20) + consigneLignes.length * 4, pageHeight - 2 * margin - 9);
    if (y + hauteurEstimee > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }

    doc.setFontSize(12);
    doc.setFont("PlexSans", "bold");
    doc.setTextColor(...themeRgb("pdf-heading"));
    doc.text(libelleGroupe(g), margin, y);

    if (qte > 1) {
      doc.setFontSize(10);
      doc.setTextColor(...themeRgb("pdf-error"));
      doc.text(`x ${fmt(qte)}`, pageWidth - margin, y, {
        align: "right",
      });
    }
    y += 5;

    doc.setFontSize(9);
    doc.setFont("PlexSans", "normal");
    doc.setTextColor(...themeRgb("pdf-muted"));
    const brutInfo =
      barre.longueurBrute !== barre.longueurBarre
        ? ` (barre ${fmt(barre.longueurBrute)} mm)`
        : "";
    doc.text(
      `Longueur utile : ${fmt(barre.longueurBarre)} mm${brutInfo}  |  ${fmt(barre.coupes.length)} coupe(s) par barre`,
      margin,
      y,
    );
    y += 4;
    if (methodeCoupe === "ruban") {
      doc.setFont("PlexSans", "bold"); doc.setTextColor(...themeRgb("piece-ink"));
      doc.text(RAPPEL_RUBAN, margin, y);
      doc.setFont("PlexSans", "normal");
      y += 4;
    }

    const margeDebut = barre.margeDebut ?? 0;
    const margeFin = barre.margeFin ?? 0;
    const coupesGroupes = grouperCoupesConsecutives(barre.coupes, traitScie, margeDebut);
    const svg = new DOMParser().parseFromString(dessin.source, "image/svg+xml").documentElement;
    await svg2pdf(svg, doc, { x: margin, y, width: pageWidth - 2 * margin, height: dessin.hauteur });
    y += dessin.hauteur + 6;

    doc.setTextColor(...themeRgb("piece-ink"));
    doc.setFont("PlexSans", "bold");
    doc.setFontSize(9);
    doc.text(`Chute finale : ${fmt(barre.chute)} mm${sansTypes ? "" : barre.chuteReutilisable ? aConserver ? ` — À conserver - ${libelleProfil(barre.profil)}` : consigne ? " — Non retenue" : " — Conservable" : " — Déchet"}`, margin, y);
    y += 4;
    if (aConserver) {
      doc.setTextColor(...themeRgb("pdf-print-ink"));
      for (const ligne of consigneLignes) {
        if (y + 4 > pageHeight - margin) { doc.addPage(); y = margin; }
        doc.text(ligne, margin, y); y += 4;
      }
      y += 2;
      doc.setTextColor(...themeRgb("piece-ink"));
    }

    doc.setFont("PlexSans", "normal");
    doc.setFontSize(8);
    doc.text(`Marge début : ${fmt(margeDebut)} mm | Marge fin : ${fmt(margeFin)} mm`, margin, y);
    y += 4;
    doc.text("Cotes mesurées depuis l’extrémité brute de la barre", margin, y);
    y += 5;

    doc.setFont("PlexSans", "normal");
    const body: string[][] = coupesGroupes.map((c, i) => [
      `${fmt(i + 1)}`,
      c.nom,
      `${fmt(c.longueur)} mm`,
      `${fmt(c.quantite)}`,
      lignesReperes(c.reperes, methodeCoupe).join("\n"),
    ]);
    autoTable(doc, {
      startY: y,
      head: [["#", "Pièce", "Longueur de coupe", "Quantité", "Repère cumulé (mm)"]],
      didParseCell: ({ cell, column, section }) => {
        if (column.index !== 4) return;
        doc.setFont("PlexSans", section === "head" ? "bold" : "normal");
        doc.setFontSize(9);
        const lignes = section === "head" ? [cell.text.join(" ")] : cell.text;
        cell.text = lignes;
        const width = Math.max(...lignes.map(t => doc.getTextWidth(t)));
        if (width > 76) cell.styles.fontSize = 9 * 76 / width;
      },
      body,
      theme: "striped",
      pageBreak: "avoid",
      styles: { fontSize: 9 },
      headStyles: { fillColor: themeRgb("pdf-table-head"), textColor: themeRgb("pdf-heading") },
      margin: { left: margin, right: margin },
      columnStyles: {
        0: { cellWidth: 12, halign: "right" },
        1: { cellWidth: 32 },
        2: { cellWidth: 36, halign: "right" },
        3: { cellWidth: 20, halign: "right" },
        4: { cellWidth: 80, halign: "right", overflow: "visible" },
      },
    });
    // @ts-expect-error
    y = doc.lastAutoTable.finalY + 8;
  }
  }

  if (consigne && chutesPDF.etiquettes && chutesProfils.length > 0) ajouterEtiquettes(doc, chutesProfils, chutesPDF, infos, date);

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("PlexSans", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...themeRgb("pdf-muted"));
    doc.text(`Page ${fmt(i)} / ${fmt(totalPages)}`, pageWidth - margin, pageHeight - 8, {
      align: "right",
    });
    const pied = [
      "Linear",
      infos.chantier?.trim() || null,
      infos.numeroTache?.trim() ? `tâche ${infos.numeroTache.trim()}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    doc.text(pied, margin, pageHeight - 8);
  }

  const slug = (infos.numeroTache?.trim() || infos.chantier?.trim() || `${Date.now()}`)
    .replace(/[^a-z0-9-_]+/gi, "-")
    .toLowerCase();
  doc.save(`fiche-debit-${slug}.pdf`);
}
