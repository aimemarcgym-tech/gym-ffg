"use client";

import { useEffect, useRef, useState } from "react";

// Sélecteur de date aux couleurs de l'application (le calendrier natif du navigateur ne se laisse pas styler).
// Valeurs au format AAAA-MM-JJ. `marques` : jours signalés par un point (par exemple les jours déjà notés).
// `optionnel` : la date peut rester vide (bouton « Effacer ») ; `petit` : version compacte, date abrégée.

const JOURS = ["lu", "ma", "me", "je", "ve", "sa", "di"];

const iso = (a: number, m: number, j: number) => `${a}-${String(m + 1).padStart(2, "0")}-${String(j).padStart(2, "0")}`;

function aujourdHui(): string {
  const d = new Date();
  return iso(d.getFullYear(), d.getMonth(), d.getDate());
}

function lisible(d: string, court = false): string {
  const dt = new Date(d + "T00:00:00");
  if (Number.isNaN(dt.getTime())) return d;
  const t = dt.toLocaleDateString("fr-FR", court ? { weekday: "short", day: "numeric", month: "short", year: "numeric" } : { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// Mois de la date (ou du jour, si la date est vide).
function moisDe(d: string) {
  const [a, m] = (/^\d{4}-\d{2}-\d{2}$/.test(d) ? d : aujourdHui()).split("-").map(Number);
  return { a, m: m - 1 };
}

export default function ChoixDate({
  valeur,
  onChange,
  marques,
  id,
  optionnel,
  petit,
  vide = "Choisir une date",
}: {
  valeur: string;
  onChange: (d: string) => void;
  marques?: Set<string>;
  id?: string;
  optionnel?: boolean;
  petit?: boolean;
  // Texte du bouton quand la date est vide.
  vide?: string;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [mois, setMois] = useState(() => moisDe(valeur));
  // Décalage horizontal du calendrier par rapport au bouton, pour qu'il reste entièrement dans l'écran (mobile compris).
  const [decalX, setDecalX] = useState(0);
  const boite = useRef<HTMLDivElement>(null);

  // À l'ouverture, le calendrier montre le mois de la date choisie.
  function basculer() {
    if (!ouvert) {
      setMois(moisDe(valeur));
      const r = boite.current?.getBoundingClientRect();
      if (r) {
        const largeur = Math.min(288, window.innerWidth - 16);
        const gauche = Math.min(Math.max(r.left, 8), window.innerWidth - largeur - 8);
        setDecalX(gauche - r.left);
      }
    }
    setOuvert((o) => !o);
  }

  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: MouseEvent) => {
      if (boite.current && !boite.current.contains(e.target as Node)) setOuvert(false);
    };
    const echap = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    document.addEventListener("mousedown", dehors);
    document.addEventListener("keydown", echap);
    return () => {
      document.removeEventListener("mousedown", dehors);
      document.removeEventListener("keydown", echap);
    };
  }, [ouvert]);

  function decaler(n: number) {
    setMois(({ a, m }) => {
      const d = new Date(a, m + n, 1);
      return { a: d.getFullYear(), m: d.getMonth() };
    });
  }

  function choisir(d: string) {
    onChange(d);
    setOuvert(false);
  }

  // Grille de 6 semaines commençant un lundi, avec les jours des mois voisins.
  const premier = new Date(mois.a, mois.m, 1);
  const decalage = (premier.getDay() + 6) % 7;
  const cases = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(mois.a, mois.m, 1 - decalage + i);
    return { cle: iso(d.getFullYear(), d.getMonth(), d.getDate()), jour: d.getDate(), dansMois: d.getMonth() === mois.m, weekEnd: i % 7 >= 5 };
  });
  const titre = premier.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const auj = aujourdHui();

  return (
    <div ref={boite} className="relative">
      <button
        id={id}
        type="button"
        onClick={basculer}
        aria-expanded={ouvert}
        className={`flex items-center whitespace-nowrap rounded-lg border bg-surface-alt transition-colors ${petit ? "gap-1.5 px-2 py-0.5 text-xs" : "gap-2 px-3 py-1.5 text-sm"} ${valeur ? "text-foreground" : "text-muted"} ${ouvert ? "border-accent-solid" : "border-border-strong hover:border-accent-solid/60"}`}
      >
        <svg viewBox="0 0 16 16" className={`${petit ? "h-3.5 w-3.5" : "h-4 w-4"} shrink-0 text-muted`} fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <rect x="2" y="3" width="12" height="11" rx="2" />
          <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" strokeLinecap="round" />
        </svg>
        {valeur ? lisible(valeur, petit) : vide}
      </button>

      {ouvert && (
        <div style={{ left: decalX, width: "min(18rem, calc(100vw - 1rem))" }} className="absolute top-full z-50 mt-2 rounded-xl border border-border-strong bg-surface-alt p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => decaler(-1)} aria-label="Mois précédent" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground">
              ‹
            </button>
            <span className="text-sm font-semibold text-foreground first-letter:uppercase">{titre}</span>
            <button type="button" onClick={() => decaler(1)} aria-label="Mois suivant" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground">
              ›
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {JOURS.map((j) => (
              <span key={j} className="py-1 text-[11px] font-medium tracking-wide text-muted uppercase">
                {j}
              </span>
            ))}
            {cases.map((c) => {
              const choisi = c.cle === valeur;
              const estAuj = c.cle === auj;
              return (
                <button
                  key={c.cle}
                  type="button"
                  onClick={() => choisir(c.cle)}
                  aria-label={lisible(c.cle)}
                  aria-pressed={choisi}
                  className={`relative flex h-8 items-center justify-center rounded-lg text-sm transition-colors ${
                    choisi
                      ? "accent-gradient font-semibold text-white"
                      : `${c.dansMois ? (c.weekEnd ? "text-muted" : "text-foreground") : "text-muted/40"} hover:bg-surface ${estAuj ? "ring-1 ring-accent-solid/70" : ""}`
                  }`}
                >
                  {c.jour}
                  {marques?.has(c.cle) && <span className={`absolute bottom-0.5 h-1 w-1 rounded-full ${choisi ? "bg-white" : "bg-accent-solid"}`} />}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-border-subtle pt-2">
            {marques && marques.size > 0 ? (
              <span className="flex items-center gap-1.5 text-[11px] text-muted">
                <span className="h-1 w-1 rounded-full bg-accent-solid" /> appel déjà fait
              </span>
            ) : optionnel && valeur ? (
              <button type="button" onClick={() => choisir("")} className="text-xs text-muted hover:text-foreground">
                Effacer
              </button>
            ) : (
              <span />
            )}
            <button type="button" onClick={() => choisir(auj)} className="accent-gradient-text text-xs font-semibold">
              Aujourd’hui
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
