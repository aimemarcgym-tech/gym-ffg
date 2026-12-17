"use client";

import { useState } from "react";
import { supprimerAppel, type Appel, type Equipe, type Gymnaste, type Presence } from "@/lib/data";
import { aujourdHui, decaler, libelleLibre, periodeDe, sousPeriodes, type Echelle, type Periode } from "@/lib/periodes";
import { couleurEquipe, ongletBouton, onglets, panneau } from "@/lib/styles";
import ChoixDate from "@/components/ChoixDate";
import ExportAppelPdf from "@/components/ExportAppelPdf";

// Bilan des présences par période : semaine, mois, semestre, saison (septembre à août) ou dates libres.
// Pour chaque équipe : le détail par gymnaste, l'évolution de l'assiduité de l'équipe (semaines du mois, mois du semestre ou de la
// saison) et les entraînements de la période, qu'on peut rouvrir ou effacer.

const CLE_ECHELLE = "ffg:bilan-echelle";

const ECHELLES: { id: Echelle; label: string }[] = [
  { id: "semaine", label: "Semaine" },
  { id: "mois", label: "Mois" },
  { id: "semestre", label: "Semestre" },
  { id: "saison", label: "Saison" },
  { id: "libre", label: "Libre" },
];

const NOTES: { id: Presence; label: string }[] = [
  { id: "present", label: "Présente" },
  { id: "retard", label: "En retard" },
  { id: "absent", label: "Absente" },
  { id: "excuse", label: "Excusée" },
];

const couleurTaux = (t: number | null) => (t === null ? "text-muted" : t >= 80 ? "text-success" : t >= 50 ? "text-yellow-300" : "text-danger");
const fondTaux = (t: number) => (t >= 80 ? "bg-emerald-400" : t >= 50 ? "bg-yellow-400" : "bg-rose-400");

// Assiduité d'une liste d'appels pour des gymnastes données : présente ou en retard ÷ notes.
function taux(appels: Appel[], ids: string[]): number | null {
  let la = 0;
  let notes = 0;
  for (const a of appels)
    for (const id of ids) {
      const p = a.presences[id];
      if (!p) continue;
      notes++;
      if (p === "present" || p === "retard") la++;
    }
  return notes ? Math.round((la / notes) * 100) : null;
}

function dateCourte(d: string): string {
  return new Date(d + "T00:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "2-digit" });
}

export default function BilanPresences({
  equipes,
  membres,
  appels,
  rang,
  onOuvrir,
  onChange,
}: {
  equipes: Equipe[];
  membres: (e: Equipe) => Gymnaste[];
  appels: Appel[];
  rang: (e: Equipe) => number;
  // Rouvre l'appel d'une date dans l'onglet Appel.
  onOuvrir: (date: string) => void;
  onChange: () => void;
}) {
  const [echelle, setEchelle] = useState<Echelle>(() => {
    try {
      const e = localStorage.getItem(CLE_ECHELLE);
      if (ECHELLES.some((x) => x.id === e)) return e as Echelle;
    } catch {}
    return "mois";
  });
  const [ref, setRef] = useState(aujourdHui);
  const [du, setDu] = useState("");
  const [au, setAu] = useState("");
  const [aEffacer, setAEffacer] = useState<string | null>(null);

  function choisirEchelle(e: Echelle) {
    setEchelle(e);
    try {
      localStorage.setItem(CLE_ECHELLE, e);
    } catch {}
  }

  const periode: Periode = echelle === "libre" ? { du, au, libelle: libelleLibre(du, au) } : periodeDe(echelle, ref);
  const dans = (d: string) => (!periode.du || d >= periode.du) && (!periode.au || d <= periode.au);
  const enCours = echelle !== "libre" && dans(aujourdHui());

  async function effacer(e: Equipe, d: string) {
    if (aEffacer !== `${e.id}|${d}`) {
      setAEffacer(`${e.id}|${d}`);
      return;
    }
    setAEffacer(null);
    await supprimerAppel(e.id, d);
    onChange();
  }

  return (
    <div className="space-y-6">
      <section className={`${panneau} space-y-3`}>
        <div className={onglets}>
          {ECHELLES.map((e) => (
            <button key={e.id} type="button" onClick={() => choisirEchelle(e.id)} className={ongletBouton(echelle === e.id, "flex-1 px-1 py-1.5")}>
              {e.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {echelle === "libre" ? (
            <div className="flex flex-wrap items-center gap-2">
              <ChoixDate valeur={du} onChange={setDu} optionnel vide="Début" />
              <span className="text-sm text-muted">au</span>
              <ChoixDate valeur={au} onChange={setAu} optionnel vide="Fin" />
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setRef(decaler(echelle, ref, -1))} aria-label="Période précédente" className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong text-muted hover:border-accent-solid/60 hover:text-foreground">
                ‹
              </button>
              <span className="min-w-[12rem] px-2 text-center text-sm font-semibold text-foreground">{periode.libelle}</span>
              <button type="button" onClick={() => setRef(decaler(echelle, ref, 1))} aria-label="Période suivante" className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong text-muted hover:border-accent-solid/60 hover:text-foreground">
                ›
              </button>
              {!enCours && (
                <button type="button" onClick={() => setRef(aujourdHui())} className="ml-2 text-xs text-muted underline hover:text-foreground">
                  Revenir à aujourd’hui
                </button>
              )}
            </div>
          )}
          <ExportAppelPdf equipes={equipes} membres={membres} appels={appels} du={periode.du} au={periode.au} periode={periode.libelle} />
        </div>
      </section>

      {equipes.map((e) => {
        const coul = couleurEquipe(e.nom, rang(e));
        const liste = membres(e);
        const ids = liste.map((g) => g.id);
        const historique = appels.filter((a) => a.equipeId === e.id && dans(a.date)).sort((a, b) => b.date.localeCompare(a.date));
        const global = taux(historique, ids);
        const evolution = sousPeriodes(echelle, periode).map((sp) => ({ ...sp, taux: taux(historique.filter((a) => a.date >= sp.du && a.date <= sp.au), ids) }));
        return (
          <div key={e.id} className={`rounded-lg border ${coul.border} bg-surface p-4`}>
            <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className={`text-base font-semibold ${coul.text}`}>{e.nom}</h3>
              <span className="text-xs text-muted">
                {historique.length} entraînement{historique.length > 1 ? "s" : ""} noté{historique.length > 1 ? "s" : ""}
              </span>
              {global !== null && (
                <span className="text-xs text-muted">
                  · assiduité de l’équipe <span className={`font-semibold ${couleurTaux(global)}`}>{global} %</span>
                </span>
              )}
            </div>
            {historique.length === 0 ? (
              <p className="text-sm text-muted">Aucun appel sur cette période.</p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-muted">
                        <th className="py-1 pr-3 font-medium">Gymnaste</th>
                        {NOTES.map((s) => (
                          <th key={s.id} className="px-2 py-1 text-center font-medium">
                            {s.label}
                          </th>
                        ))}
                        <th className="px-2 py-1 text-center font-medium">Assiduité</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {liste.map((g) => {
                        const n = Object.fromEntries(NOTES.map((s) => [s.id, historique.filter((a) => a.presences[g.id] === s.id).length])) as Record<Presence, number>;
                        const t = taux(historique, [g.id]);
                        return (
                          <tr key={g.id}>
                            <td className="py-1.5 pr-3 text-foreground">
                              {g.prenom} {g.nom}
                            </td>
                            {NOTES.map((s) => (
                              <td key={s.id} className="px-2 py-1.5 text-center text-muted">
                                {n[s.id] || "·"}
                              </td>
                            ))}
                            <td className={`px-2 py-1.5 text-center font-semibold ${couleurTaux(t)}`}>{t === null ? "–" : `${t} %`}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {evolution.length > 1 && (
                  <div className="mt-5">
                    <p className="mb-2 text-xs font-medium text-muted">Assiduité de l’équipe par {echelle === "mois" ? "semaine" : "mois"}</p>
                    <div className="flex items-end gap-1.5 overflow-x-auto pb-1">
                      {evolution.map((sp) => (
                        <div key={sp.du} className="flex min-w-[2.5rem] flex-1 flex-col items-center gap-1" title={sp.taux === null ? "Aucun appel" : `${sp.taux} %`}>
                          <span className={`text-[10px] font-semibold ${couleurTaux(sp.taux)}`}>{sp.taux === null ? "" : `${sp.taux}%`}</span>
                          <div className="flex h-16 w-full items-end rounded bg-surface-alt">
                            {sp.taux !== null && <div className={`w-full rounded ${fondTaux(sp.taux)}`} style={{ height: `${Math.max(sp.taux, 3)}%` }} />}
                          </div>
                          <span className="text-[10px] whitespace-nowrap text-muted">{sp.libelle}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {historique.map((a) => {
                    const la = Object.values(a.presences).filter((p) => p === "present" || p === "retard").length;
                    return (
                      <span key={a.id} className="flex items-center gap-1 rounded-full border border-border-strong px-1 py-0.5 text-xs">
                        <button type="button" onClick={() => onOuvrir(a.date)} title="Ouvrir cet appel" className="px-1.5 text-muted hover:text-foreground">
                          {dateCourte(a.date)} · {la}/{Object.keys(a.presences).length}
                        </button>
                        <button type="button" onClick={() => effacer(e, a.date)} onBlur={() => setAEffacer(null)} title="Effacer cet appel" aria-label={`Effacer l’appel du ${dateCourte(a.date)}`} className="rounded-full px-1 text-muted hover:text-danger">
                          {aEffacer === `${e.id}|${a.date}` ? <span className="text-danger">Effacer ?</span> : "×"}
                        </button>
                      </span>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
