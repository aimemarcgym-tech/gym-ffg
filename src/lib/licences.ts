import { getDb, type LicenceStockee } from "@/lib/idb";
import { cleCible, type CibleResultat } from "@/lib/resultats";

// Une licence se range sous une gymnaste (« gymnaste:ID ») ou sous toute une équipe (« equipe:ID », pour un fichier groupé).
export type CibleLicence = CibleResultat;

// Deux sortes de documents par gymnaste : la licence et le certificat médical.
export type SorteDocument = "licence" | "certificat";
export const sorteDe = (l: { sorte?: SorteDocument }): SorteDocument => l.sorte ?? "licence";

// Formats acceptés : photos (JPEG, PNG, HEIC, WebP…) et PDF.
export const FORMATS_LICENCE = "image/*,.jpg,.jpeg,.png,.heic,.heif,.webp,.pdf";

// Les navigateurs n'affichent pas le HEIC des iPhone : ces fichiers s'ouvrent ou se téléchargent sans aperçu.
export const estImageAffichable = (l: { mimeType: string; fileName: string }) =>
  l.mimeType.startsWith("image/") && !/hei[cf]/i.test(l.mimeType) && !/\.hei[cf]$/i.test(l.fileName);

export async function toutesLesLicences(): Promise<LicenceStockee[]> {
  const liste = await (await getDb()).getAll("licences");
  return liste.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function addLicence(c: CibleLicence, fichier: File, sorte: SorteDocument = "licence"): Promise<LicenceStockee> {
  const l: LicenceStockee = {
    id: crypto.randomUUID(),
    cible: cleCible(c),
    fileName: fichier.name,
    mimeType: fichier.type || "application/octet-stream",
    size: fichier.size,
    blob: fichier,
    createdAt: new Date().toISOString(),
    sorte,
  };
  await (await getDb()).put("licences", l);
  return l;
}

export async function deleteLicence(id: string): Promise<void> {
  await (await getDb()).delete("licences", id);
}

// Suppression d'une équipe ou d'une gymnaste : ses licences partent avec elle.
export async function supprimerLicencesCible(c: CibleLicence): Promise<void> {
  const db = await getDb();
  const liste = await db.getAllFromIndex("licences", "cible", cleCible(c));
  await Promise.all(liste.map((l) => db.delete("licences", l.id)));
}

// Sauvegarde : remplacement complet.
export async function remplacerLicences(liste: LicenceStockee[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction("licences", "readwrite");
  await tx.store.clear();
  for (const l of liste) await tx.store.put(l);
  await tx.done;
}
