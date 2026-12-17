"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDialogues } from "@/components/Dialogues";
import ChoixDate from "@/components/ChoixDate";
import { capturerPages, nomFichierPdf, pdfDepuisImages, telecharger } from "@/lib/pdf-mouvements";
import { getNiveau } from "@/regulation/loader";
import type { Appel, Equipe, Gymnaste, Presence } from "@/lib/data";

// Feuille de présence en PDF : pour chaque équipe, les gymnastes en lignes et les entraînements en colonnes (16 par page, A4
// paysage), avec le total de chaque note et l'assiduité sur toute la période. Même méthode que le PDF des mouvements : les pages
// sont montées hors écran, en clair, puis capturées en images.

const COLONNES_PAR_PAGE = 16;

const NOTES: { id: Presence; court: string; label: string; fond: string; texte: string }[] = [
  { id: "present", court: "P", label: "Présente", fond: "#dcfce7", texte: "#166534" },
  { id: "retard", court: "R", label: "En retard", fond: "#fef9c3", texte: "#854d0e" },
  { id: "absent", court: "A", label: "Absente", fond: "#fee2e2", texte: "#991b1b" },
  { id: "excuse", court: "E", label: "Excusée", fond: "#dbeafe", texte: "#1e40af" },
];

const dateCourte = (d: string) => {
  const dt = new Date(d + "T00:00:00");
  return {
    jour: dt.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", ""),
    date: dt.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
  };
};
const dateLongue = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

interface PageEquipe {
  equipe: Equipe;
  membres: Gymnaste[];
  dates: string[]; // toutes les dates de la période (pour les totaux)
  morceau: string[]; // dates affichées sur cette page
  numero: number;
  total: number;
  appels: Appel[];
}

function Feuille({ pages, periode, onPret }: { pages: PageEquipe[]; periode: string; onPret: (racine: HTMLElement) => void }) {
  const racine = useRef<HTMLDivElement>(null);
  const edition = new Date().toLocaleDateString("fr-FR", { dateStyle: "long" });

  useLayoutEffect(() => {
    const t = window.setTimeout(() => racine.current && onPret(racine.current), 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cellule = "border border-[#9ca3af] px-1 py-1 text-center";
  return (
    <div ref={racine} className="feuille-impression" data-orientation="paysage" aria-hidden="true" inert>
      {pages.map((p, i) => {
        const note = (g: Gymnaste, d: string) => p.appels.find((a) => a.date === d)?.presences[g.id];
        return (
          <section key={i} className="page-impression bg-white p-1 text-[#111827]">
            <div className="mb-3 flex items-baseline justify-between border-b border-[#9ca3af] pb-2">
              <div>
                <p className="text-lg font-bold">Feuille de présence · {p.equipe.nom}</p>
                <p className="text-xs text-[#4b5563]">
                  {getNiveau(p.equipe.niveau).label} · {periode} · {p.dates.length} entraînement{p.dates.length > 1 ? "s" : ""}
                </p>
              </div>
              <p className="text-xs text-[#4b5563]">
                Édité le {edition}
                {p.total > 1 ? ` · page ${p.numero}/${p.total}` : ""}
              </p>
            </div>
            {p.dates.length === 0 ? (
              <p className="text-sm text-[#4b5563]">Aucun appel sur cette période.</p>
            ) : (
              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr className="bg-[#f3f4f6]">
                    <th className="border border-[#9ca3af] px-2 py-1 text-left">Gymnaste</th>
                    {p.morceau.map((d) => (
                      <th key={d} className={`${cellule} w-[38px] font-medium leading-tight`}>
                        <span className="block text-[9px] text-[#4b5563]">{dateCourte(d).jour}</span>
                        {dateCourte(d).date}
                      </th>
                    ))}
                    {NOTES.map((n) => (
                      <th key={n.id} className={`${cellule} w-[34px]`} title={n.label}>
                        {n.court}
                      </th>
                    ))}
                    <th className={`${cellule} w-[62px]`}>Assiduité</th>
                  </tr>
                </thead>
                <tbody>
                  {p.membres.map((g) => {
                    const n = Object.fromEntries(NOTES.map((x) => [x.id, p.dates.filter((d) => note(g, d) === x.id).length])) as Record<Presence, number>;
                    const tot = n.present + n.retard + n.absent + n.excuse;
                    const taux = tot ? Math.round(((n.present + n.retard) / tot) * 100) : null;
                    return (
                      <tr key={g.id}>
                        <td className="border border-[#9ca3af] px-2 py-1 font-medium whitespace-nowrap">
                          {g.prenom} {g.nom}
                        </td>
                        {p.morceau.map((d) => {
                          const v = NOTES.find((x) => x.id === note(g, d));
                          return (
                            <td key={d} className={`${cellule} font-bold`} style={v ? { background: v.fond, color: v.texte } : { color: "#9ca3af" }}>
                              {v ? v.court : "·"}
                            </td>
                          );
                        })}
                        {NOTES.map((x) => (
                          <td key={x.id} className={cellule}>
                            {n[x.id] || ""}
                          </td>
                        ))}
                        <td className={`${cellule} font-bold`} style={{ color: taux === null ? "#9ca3af" : taux >= 80 ? "#15803d" : taux >= 50 ? "#b45309" : "#b91c1c" }}>
                          {taux === null ? "–" : `${taux} %`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#4b5563]">
              {NOTES.map((n) => (
                <span key={n.id} className="flex items-center gap-1">
                  <span className="inline-block rounded px-1 font-bold" style={{ background: n.fond, color: n.texte }}>
                    {n.court}
                  </span>
                  {n.label}
                </span>
              ))}
              <span>· non notée</span>
              <span>Assiduité : présente ou en retard ÷ entraînements notés{p.total > 1 ? " (totaux sur toute la période)" : ""}.</span>
            </p>
          </section>
        );
      })}
    </div>
  );
}

export default function ExportAppelPdf({ equipes, membres, appels }: { equipes: Equipe[]; membres: (e: Equipe) => Gymnaste[]; appels: Appel[] }) {
  const { informer } = useDialogues();
  const [du, setDu] = useState("");
  const [au, setAu] = useState("");
  const [feuille, setFeuille] = useState<{ pages: PageEquipe[]; periode: string; n: number } | null>(null);

  function lancer() {
    const dansPeriode = (d: string) => (!du || d >= du) && (!au || d <= au);
    const pages: PageEquipe[] = equipes.flatMap((equipe) => {
      const ap = appels.filter((a) => a.equipeId === equipe.id && dansPeriode(a.date));
      const dates = [...new Set(ap.map((a) => a.date))].sort();
      const morceaux: string[][] = [];
      for (let i = 0; i < dates.length; i += COLONNES_PAR_PAGE) morceaux.push(dates.slice(i, i + COLONNES_PAR_PAGE));
      if (morceaux.length === 0) morceaux.push([]);
      return morceaux.map((morceau, i) => ({ equipe, membres: membres(equipe), dates, morceau, numero: i + 1, total: morceaux.length, appels: ap }));
    });
    const periode = du && au ? `du ${dateLongue(du)} au ${dateLongue(au)}` : du ? `depuis le ${dateLongue(du)}` : au ? `jusqu’au ${dateLongue(au)}` : "toute la saison";
    setFeuille((f) => ({ pages, periode, n: (f?.n ?? 0) + 1 }));
  }

  async function creer(racine: HTMLElement) {
    try {
      const images = await capturerPages(racine);
      const fr = (d: string) => d.split("-").reverse().join("-");
      const periode = du && au ? ` - du ${fr(du)} au ${fr(au)}` : du ? ` - depuis le ${fr(du)}` : au ? ` - jusqu'au ${fr(au)}` : "";
      const nom = `Appel - ${equipes.map((e) => e.nom).join(", ")}${periode}`;
      telecharger(pdfDepuisImages(images, "paysage"), nomFichierPdf(nom));
    } catch (e) {
      await informer(`Le PDF n’a pas pu être créé (${e instanceof Error ? e.message : "erreur inconnue"}).`, "PDF");
    } finally {
      setFeuille(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted">Période :</span>
      <ChoixDate valeur={du} onChange={setDu} optionnel petit vide="Début" />
      <span className="text-xs text-muted">au</span>
      <ChoixDate valeur={au} onChange={setAu} optionnel petit vide="Fin" />
      <button type="button" onClick={lancer} disabled={!!feuille} className="accent-gradient rounded-lg px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50">
        {feuille ? "Création du PDF…" : "Télécharger en PDF"}
      </button>
      {feuille && createPortal(<Feuille key={feuille.n} pages={feuille.pages} periode={feuille.periode} onPret={creer} />, document.body)}
    </div>
  );
}
