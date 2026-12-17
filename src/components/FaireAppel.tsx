"use client";

import { useEffect, useState } from "react";
import { getAppels, getClubs, getEquipes, getGymnastes, noterPresence, type Appel, type Club, type Equipe, type Gymnaste, type Presence } from "@/lib/data";
import { getNiveau } from "@/regulation/loader";
import ChoixDate from "@/components/ChoixDate";
import BilanPresences from "@/components/BilanPresences";
import { couleurEquipe, ongletBouton, onglets, panneau, titrePanneau, vide } from "@/lib/styles";

const CLE_SELECTION = "ffg:appel-equipes";

const ETATS: { id: Presence; label: string; court: string; actif: string }[] = [
  { id: "present", label: "Présente", court: "P", actif: "border-emerald-400/60 bg-emerald-400/20 text-emerald-200" },
  { id: "retard", label: "En retard", court: "R", actif: "border-yellow-400/60 bg-yellow-400/20 text-yellow-200" },
  { id: "absent", label: "Absente", court: "A", actif: "border-rose-400/60 bg-rose-400/20 text-rose-200" },
  { id: "excuse", label: "Excusée", court: "E", actif: "border-sky-400/60 bg-sky-400/20 text-sky-200" },
];

// Date du jour de l'appareil (et non en heure universelle : un appel du soir reste sur le bon jour).
function aujourdHui(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const nomComplet = (g: Gymnaste) => `${g.prenom} ${g.nom}`;
const parPrenom = (a: Gymnaste, b: Gymnaste) => a.prenom.localeCompare(b.prenom, "fr") || a.nom.localeCompare(b.nom, "fr");

export default function FaireAppel() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [gymnastes, setGymnastes] = useState<Gymnaste[]>([]);
  const [appels, setAppels] = useState<Appel[]>([]);
  const [pret, setPret] = useState(false);
  const [date, setDate] = useState(aujourdHui);
  // Équipes appelées : le choix est gardé sur l'appareil pour le prochain entraînement.
  const [choisies, setChoisies] = useState<string[]>([]);
  // Onglet affiché : l'appel du jour ou le bilan par période.
  const [vue, setVue] = useState<"appel" | "bilan">("appel");

  async function charger() {
    const [c, e, g, a] = await Promise.all([getClubs(), getEquipes(), getGymnastes(), getAppels()]);
    setClubs(c);
    setEquipes(e);
    setGymnastes(g);
    setAppels(a);
    setPret(true);
  }

  useEffect(() => {
    try {
      const l = JSON.parse(localStorage.getItem(CLE_SELECTION) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(l)) setChoisies(l.filter((x): x is string => typeof x === "string"));
    } catch {}
    charger();
  }, []);

  function basculer(id: string) {
    const l = choisies.includes(id) ? choisies.filter((x) => x !== id) : [...choisies, id];
    setChoisies(l);
    try {
      localStorage.setItem(CLE_SELECTION, JSON.stringify(l));
    } catch {}
  }

  const selection = equipes.filter((e) => choisies.includes(e.id));
  const rang = (e: Equipe) => equipes.filter((x) => x.clubId === e.clubId).findIndex((x) => x.id === e.id) + 1;
  const membres = (e: Equipe) => e.gymnasteIds.map((id) => gymnastes.find((g) => g.id === id)).filter((g): g is Gymnaste => !!g).sort(parPrenom);
  const appelDe = (equipeId: string, d: string) => appels.find((a) => a.equipeId === equipeId && a.date === d);

  // Une gymnaste de plusieurs équipes appelées ensemble est notée dans chacune.
  async function noter(gymnasteId: string, p: Presence | null) {
    const ids = selection.filter((e) => e.gymnasteIds.includes(gymnasteId)).map((e) => e.id);
    await noterPresence(ids, date, gymnasteId, p);
    setAppels(await getAppels());
  }

  async function toutesPresentes(e: Equipe) {
    for (const g of membres(e)) if (!appelDe(e.id, date)?.presences[g.id]) await noterPresence(selection.filter((x) => x.gymnasteIds.includes(g.id)).map((x) => x.id), date, g.id, "present");
    setAppels(await getAppels());
  }

  if (!pret) return null;

  const clubsTries = [...clubs].sort((a, b) => a.nom.localeCompare(b.nom, "fr")).filter((c) => equipes.some((e) => e.clubId === c.id));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-foreground">
          <span className="accent-gradient-text">Faire l’appel</span>
        </h1>
        <p className="text-sm text-muted">Choisis les équipes de l’entraînement, puis note chaque gymnaste. Tout est enregistré au fur et à mesure.</p>
      </div>

      <div className={`${onglets} max-w-sm`}>
        <button type="button" onClick={() => setVue("appel")} className={ongletBouton(vue === "appel")}>
          Appel
        </button>
        <button type="button" onClick={() => setVue("bilan")} className={ongletBouton(vue === "bilan")}>
          Bilan
        </button>
      </div>

      {equipes.length === 0 ? (
        <p className={vide}>Aucune équipe pour le moment. Crée une équipe depuis l’Accueil pour pouvoir faire l’appel.</p>
      ) : (
        <section className={panneau}>
          <h2 className={titrePanneau}>{vue === "appel" ? "Équipes à l’entraînement" : "Équipes du bilan"}</h2>
          <div className="space-y-3">
            {clubsTries.map((c) => (
              <div key={c.id}>
                {clubsTries.length > 1 && <p className="mb-1.5 text-xs font-medium text-muted">{c.nom}</p>}
                <div className="flex flex-wrap gap-2">
                  {equipes
                    .filter((e) => e.clubId === c.id)
                    .map((e) => {
                      const coul = couleurEquipe(e.nom, rang(e));
                      const on = choisies.includes(e.id);
                      return (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => basculer(e.id)}
                          aria-pressed={on}
                          className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${on ? `${coul.border} ${coul.bg} ${coul.text} font-semibold` : "border-border-strong text-muted hover:text-foreground"}`}
                        >
                          <span className={`h-2.5 w-2.5 rounded-full ${on ? coul.dot : "bg-border-strong"}`} />
                          {e.nom}
                          <span className="text-xs opacity-70">· {getNiveau(e.niveau).label}</span>
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
          {vue === "appel" && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4">
            <label className="text-sm text-muted" htmlFor="date-appel">
              Entraînement du
            </label>
            <ChoixDate id="date-appel" valeur={date} onChange={setDate} marques={new Set(appels.filter((a) => choisies.includes(a.equipeId)).map((a) => a.date))} />
            {date !== aujourdHui() && (
              <button type="button" onClick={() => setDate(aujourdHui())} className="text-xs text-muted underline hover:text-foreground">
                Revenir à aujourd’hui
              </button>
            )}
          </div>
          )}
        </section>
      )}

      {equipes.length > 0 && selection.length === 0 && <p className={vide}>Sélectionne au moins une équipe {vue === "appel" ? "pour faire l’appel" : "pour voir son bilan"}.</p>}

      {vue === "appel" && selection.map((e) => {
        const coul = couleurEquipe(e.nom, rang(e));
        const liste = membres(e);
        const appel = appelDe(e.id, date);
        const notees = liste.filter((g) => appel?.presences[g.id]).length;
        const la = liste.filter((g) => ["present", "retard"].includes(appel?.presences[g.id] ?? "")).length;
        return (
          <section key={e.id} className={`rounded-lg border ${coul.border} bg-surface p-4`}>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className={`h-3 w-3 rounded-full ${coul.dot}`} />
              <h2 className={`text-base font-semibold ${coul.text}`}>{e.nom}</h2>
              <span className="text-xs text-muted">
                {getNiveau(e.niveau).label} · {la}/{liste.length} présente{la > 1 ? "s" : ""}
                {notees < liste.length ? ` · ${liste.length - notees} à noter` : ""}
              </span>
              {notees < liste.length && liste.length > 0 && (
                <button type="button" onClick={() => toutesPresentes(e)} className="ml-auto rounded border border-border-strong px-3 py-1 text-xs font-medium text-foreground hover:border-accent-solid/60">
                  Toutes présentes
                </button>
              )}
            </div>
            {liste.length === 0 ? (
              <p className="text-sm text-muted">Aucune gymnaste dans cette équipe.</p>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {liste.map((g) => {
                  const p = appel?.presences[g.id];
                  return (
                    <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span className="text-sm text-foreground">{nomComplet(g)}</span>
                      <div className="flex gap-1.5">
                        {ETATS.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            title={s.label}
                            aria-pressed={p === s.id}
                            onClick={() => noter(g.id, p === s.id ? null : s.id)}
                            className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${p === s.id ? s.actif : "border-border-strong text-muted hover:text-foreground"}`}
                          >
                            <span className="sm:hidden">{s.court}</span>
                            <span className="hidden sm:inline">{s.label}</span>
                          </button>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}

      {vue === "bilan" && selection.length > 0 && (
        <BilanPresences
          equipes={selection}
          membres={membres}
          appels={appels}
          rang={rang}
          onOuvrir={(d) => {
            setDate(d);
            setVue("appel");
          }}
          onChange={async () => setAppels(await getAppels())}
        />
      )}
    </div>
  );
}
