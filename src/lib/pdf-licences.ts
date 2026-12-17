// PDF des licences et certificats d'une équipe (ou des individuelles) : un document par page, dans l'ordre de la page Licences.
// Les photos sont mises sur une page A4 (en paysage si la photo est plus large que haute) sous un titre « Équipe · Gymnaste · Licence ».
// Les PDF déposés sont repris tels quels, page par page. La bibliothèque pdf-lib n'est chargée qu'au moment de l'export.
import type { LicenceStockee } from "@/lib/idb";

export interface DocumentPdf {
  fichier: LicenceStockee;
  titre: string; // ex. « Inès Durand »
  sousTitre: string; // ex. « Équipe 1 · Licence »
}

const MM = 72 / 25.4;
const A4 = { l: 210 * MM, h: 297 * MM };
const MARGE = 12 * MM;
// Au-delà, la photo est réduite : largement assez pour imprimer une licence, et le PDF reste léger.
const COTE_MAX = 2200;

const estPdf = (f: LicenceStockee) => f.mimeType === "application/pdf" || /\.pdf$/i.test(f.fileName);

// Photo → JPEG via le navigateur (accepte JPEG, PNG, WebP… et le HEIC sur Safari). Échoue si le navigateur ne sait pas lire l'image.
async function enJpeg(blob: Blob): Promise<{ octets: Uint8Array; largeur: number; hauteur: number }> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const echelle = Math.min(1, COTE_MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * echelle));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * echelle));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponible.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Conversion impossible."))), "image/jpeg", 0.9));
    return { octets: new Uint8Array(await jpeg.arrayBuffer()), largeur: canvas.width, hauteur: canvas.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Renvoie le PDF et la liste des fichiers qui n'ont pas pu y entrer (ils ont alors une page d'avertissement à leur place).
export async function pdfDocuments(documents: DocumentPdf[], titreDocument: string): Promise<{ blob: Blob; nonIntegres: string[] }> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  pdf.setTitle(titreDocument);
  pdf.setCreator("Gestion Compétitions & Entraînements");
  const gras = await pdf.embedFont(StandardFonts.HelveticaBold);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const nonIntegres: string[] = [];

  // Helvetica ne connaît que l'alphabet latin courant : les autres caractères sont remplacés pour ne pas bloquer l'export.
  const lisible = (t: string) => t.replace(/[^ -~ -ÿ’œŒ€–—…]/g, "?");

  function entete(page: import("pdf-lib").PDFPage, d: DocumentPdf) {
    const { height } = page.getSize();
    page.drawText(lisible(d.titre), { x: MARGE, y: height - MARGE - 12, size: 14, font: gras, color: rgb(0.1, 0.1, 0.12) });
    page.drawText(lisible(d.sousTitre), { x: MARGE, y: height - MARGE - 28, size: 10, font: normal, color: rgb(0.4, 0.4, 0.45) });
    return height - MARGE - 40; // haut de la zone libre sous le titre
  }

  function pageAvertissement(d: DocumentPdf, raison: string) {
    const page = pdf.addPage([A4.l, A4.h]);
    const haut = entete(page, d);
    page.drawText(lisible(`Fichier non intégré : ${d.fichier.fileName}`), { x: MARGE, y: haut - 30, size: 12, font: gras, color: rgb(0.7, 0.2, 0.1) });
    page.drawText(lisible(raison), { x: MARGE, y: haut - 48, size: 10, font: normal, color: rgb(0.3, 0.3, 0.3) });
    nonIntegres.push(`${d.titre} : ${d.fichier.fileName}`);
  }

  for (const d of documents) {
    if (estPdf(d.fichier)) {
      try {
        const source = await PDFDocument.load(await d.fichier.blob.arrayBuffer(), { ignoreEncryption: true });
        const pages = await pdf.copyPages(source, source.getPageIndices());
        pages.forEach((p) => pdf.addPage(p));
      } catch {
        pageAvertissement(d, "Ce PDF est protégé ou abîmé : ouvre-le depuis l’onglet Licences.");
      }
      continue;
    }
    try {
      const jpeg = await enJpeg(d.fichier.blob);
      const image = await pdf.embedJpg(jpeg.octets);
      const paysage = jpeg.largeur > jpeg.hauteur;
      const page = pdf.addPage(paysage ? [A4.h, A4.l] : [A4.l, A4.h]);
      const haut = entete(page, d);
      const { width } = page.getSize();
      const utileL = width - 2 * MARGE;
      const utileH = haut - MARGE;
      const echelle = Math.min(utileL / jpeg.largeur, utileH / jpeg.hauteur);
      const w = jpeg.largeur * echelle;
      const h = jpeg.hauteur * echelle;
      page.drawImage(image, { x: MARGE + (utileL - w) / 2, y: haut - h, width: w, height: h });
    } catch {
      pageAvertissement(d, "Ce navigateur ne sait pas lire ce format (par exemple une photo HEIC d’iPhone hors de Safari).");
    }
  }

  const octets = await pdf.save();
  return { blob: new Blob([octets as BlobPart], { type: "application/pdf" }), nonIntegres };
}
