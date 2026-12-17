"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ConfirmerEnLigne } from "@/components/EnLigne";
import { useDialogues } from "@/components/Dialogues";
import { getClubs, getEquipes, getGymnastes, type Club, type Equipe, type Gymnaste } from "@/lib/data";
import { formatTaille } from "@/lib/format";
import { partagerFichiers } from "@/lib/share";
import { addLicence, deleteLicence, estImageAffichable, FORMATS_LICENCE, sorteDe, toutesLesLicences, type CibleLicence, type SorteDocument } from "@/lib/licences";
import { cleCible } from "@/lib/resultats";
import type { LicenceStockee } from "@/lib/idb";
import type { DocumentPdf } from "@/lib/pdf-licences";
import { nomFichierPdf, telecharger } from "@/lib/pdf-mouvements";
import { couleurEquipe, ongletBouton, onglets, vide } from "@/lib/styles";

type Vue = "equipes" | "individuelles";
const CLE_VUE = "ffg:licences-vue";
// Équipes dépliées, gardées sur l'appareil : les panneaux sont fermés par défaut.
const CLE_DEPLIEES = "ffg:licences-depliees";

// Adresse locale du fichier, libérée quand il n'est plus affiché.
function useUrl(blob: Blob) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

const extension = (nom: string) => (nom.match(/\.([a-z0-9]+)$/i)?.[1] ?? "fichier").toUpperCase();

// Vignette : un clic l'ouvre en grand ; la croix la supprime, après confirmation sur la vignette même.
function Vignette({ licence, onOuvrir, onSupprime }: { licence: LicenceStockee; onOuvrir: () => void; onSupprime: () => void }) {
  const url = useUrl(licence.blob);
  const image = estImageAffichable(licence);
  const [confirme, setConfirme] = useState(false);
  return (
    <div className="relative h-14 w-14 shrink-0 sm:h-16 sm:w-16">
      <button
        type="button"
        onClick={onOuvrir}
        title={licence.fileName}
        className="group h-full w-full overflow-hidden rounded-md border border-border-strong bg-surface-alt hover:border-accent-solid"
      >
        {image && url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={licence.fileName} className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-muted group-hover:text-foreground">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
            </svg>
            {extension(licence.fileName)}
          </span>
        )}
      </button>
      {confirme ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-md border border-red-400/60 bg-surface/95 text-[10px] font-semibold">
          <span className="text-red-300">Supprimer ?</span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={async () => {
                await deleteLicence(licence.id);
                onSupprime();
              }}
              className="rounded bg-red-500/80 px-1.5 py-0.5 text-white hover:bg-red-500"
            >
              Oui
            </button>
            <button type="button" onClick={() => setConfirme(false)} className="rounded border border-border-strong px-1.5 py-0.5 text-muted hover:text-foreground">
              Non
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirme(true)}
          title="Supprimer cette licence"
          aria-label={`Supprimer ${licence.fileName}`}
          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-border-strong bg-surface text-xs leading-none text-muted shadow hover:border-red-400 hover:text-red-400"
        >
          ×
        </button>
      )}
    </div>
  );
}

type ElementDefile = { licence: LicenceStockee; titre: string };

// Une page de la visionneuse. Seules les licences proches de celle affichée chargent leur image, pour rester léger avec beaucoup de licences.
function Diapo({ licence, proche, tactile }: { licence: LicenceStockee; proche: boolean; tactile: boolean }) {
  const url = useUrl(licence.blob);
  const image = estImageAffichable(licence);
  const pdf = licence.mimeType === "application/pdf" || /\.pdf$/i.test(licence.fileName);
  return (
    <div className="flex h-full w-full shrink-0 snap-center snap-always items-center justify-center">
      {!proche || !url ? null : image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={licence.fileName} draggable={false} className="max-h-full max-w-full select-none object-contain" />
      ) : pdf && !tactile ? (
        <iframe src={url} title={licence.fileName} className="h-full w-full bg-white" />
      ) : (
        <div className="flex flex-col items-center gap-3 p-6 text-center text-sm text-muted">
          <svg viewBox="0 0 24 24" className="h-14 w-14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5" />
          </svg>
          <p className="font-semibold text-foreground">{extension(licence.fileName)}</p>
          {pdf ? <p>Touche « Ouvrir » pour lire le PDF.</p> : <p>Pas d’aperçu pour ce format. Ouvre-le ou télécharge-le avec les boutons ci-dessous.</p>}
        </div>
      )}
    </div>
  );
}

// Aperçu en grand de toutes les licences affichées, posées côte à côte comme une galerie photo :
// le défilement horizontal natif du navigateur (doigt, élan, aimantation) passe de l'une à l'autre ; ‹ › et les flèches du clavier aussi.
function Visionneuse({ liste, index, onIndex, onFermer, onSupprime }: { liste: ElementDefile[]; index: number; onIndex: (i: number) => void; onFermer: () => void; onSupprime: () => void }) {
  const { informer } = useDialogues();
  const { licence, titre } = liste[index];
  const url = useUrl(licence.blob);
  const [confirme, setConfirme] = useState(false);
  const [tactile, setTactile] = useState(false);
  const piste = useRef<HTMLDivElement>(null);
  const premier = useRef(true);
  // Licence visée par un glissement automatique (‹ ›, clavier) : en chemin, on ne recale pas le compteur sur les licences traversées.
  const visee = useRef<number | null>(null);
  const avant = index > 0;
  const apres = index < liste.length - 1;

  // Bouton retour du téléphone : l'aperçu ajoute une étape à l'historique, le retour le ferme et on reste sur la page Licences.
  // Fermé autrement (Fermer, Échap, clic à côté), l'étape est retirée pour que le retour suivant quitte bien la page.
  const fermerParRetour = useRef(onFermer);
  useEffect(() => {
    fermerParRetour.current = onFermer;
  }, [onFermer]);
  useEffect(() => {
    let etape = true;
    window.history.pushState({ ...window.history.state, ffgVisionneuse: true }, "");
    const retour = () => {
      etape = false;
      fermerParRetour.current();
    };
    window.addEventListener("popstate", retour);
    return () => {
      window.removeEventListener("popstate", retour);
      if (etape) window.history.back();
    };
  }, []);

  useEffect(() => {
    // Sur un écran tactile, le cadre PDF capterait le doigt et bloquerait le défilement.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTactile(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConfirme(false);
  }, [licence.id]);

  // Amène la piste sur la licence voulue : tout de suite à l'ouverture, en glissant après un clic sur ‹ › ou une flèche du clavier.
  // Quand c'est le doigt qui a fait défiler, la piste y est déjà et rien ne bouge.
  useLayoutEffect(() => {
    const p = piste.current;
    if (!p || !p.clientWidth) return;
    if (Math.round(p.scrollLeft / p.clientWidth) !== index) {
      visee.current = premier.current ? null : index;
      p.scrollTo({ left: index * p.clientWidth, behavior: premier.current ? "instant" : "smooth" });
    }
    premier.current = false;
  }, [index, liste.length]);

  // Rotation de l'écran ou fenêtre redimensionnée : on reste sur la même licence.
  useEffect(() => {
    const f = () => {
      const p = piste.current;
      if (p) p.scrollTo({ left: index * p.clientWidth, behavior: "instant" });
    };
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, [index]);

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer();
      else if (e.key === "ArrowLeft" && avant) onIndex(index - 1);
      else if (e.key === "ArrowRight" && apres) onIndex(index + 1);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onFermer, onIndex, index, avant, apres]);

  function defilement() {
    const p = piste.current;
    if (!p || !p.clientWidth) return;
    if (visee.current !== null) {
      // Arrivé (ou presque) sur la licence visée : le doigt reprend la main.
      if (Math.abs(p.scrollLeft - visee.current * p.clientWidth) < 2) visee.current = null;
      return;
    }
    const i = Math.min(liste.length - 1, Math.max(0, Math.round(p.scrollLeft / p.clientWidth)));
    if (i !== index) onIndex(i);
  }

  async function partager() {
    const f = new File([licence.blob], licence.fileName, { type: licence.mimeType });
    if ((await partagerFichiers([f], { title: licence.fileName })) === "unsupported") await informer("Le partage n’est pas disponible sur ce navigateur. Utilisez « Télécharger ».");
  }

  const bouton = "rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-foreground hover:border-accent-solid";
  const fleche = "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border-strong bg-surface/90 text-2xl leading-none text-foreground shadow hover:border-accent-solid sm:flex";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/85 p-3 sm:p-6" onClick={onFermer}>
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{titre}</p>
            <p className="truncate text-xs text-muted" title={licence.fileName}>
              {licence.fileName} · {formatTaille(licence.size)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {liste.length > 1 && (
              <span className="rounded-full border border-border-strong px-2.5 py-0.5 text-xs font-semibold text-foreground">
                {index + 1} / {liste.length}
              </span>
            )}
            <button type="button" onClick={onFermer} className="rounded-md border border-border-strong px-3 py-1.5 text-xs font-semibold text-foreground hover:border-accent-solid">
              Fermer ✕
            </button>
          </div>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-border-subtle bg-surface">
          <div
            ref={piste}
            onScroll={defilement}
            onTouchStart={() => (visee.current = null)}
            onWheel={() => (visee.current = null)}
            className="flex h-full w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {liste.map((x, i) => (
              <Diapo key={`${x.licence.id}:${x.titre}`} licence={x.licence} proche={Math.abs(i - index) <= 2} tactile={tactile} />
            ))}
          </div>
          {avant && (
            <button type="button" onClick={() => onIndex(index - 1)} aria-label="Licence précédente" className={`${fleche} left-2`}>
              ‹
            </button>
          )}
          {apres && (
            <button type="button" onClick={() => onIndex(index + 1)} aria-label="Licence suivante" className={`${fleche} right-2`}>
              ›
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {confirme ? (
            <ConfirmerEnLigne
              question="Supprimer cette licence ?"
              onAnnuler={() => setConfirme(false)}
              onConfirmer={async () => {
                await deleteLicence(licence.id);
                onSupprime();
              }}
            />
          ) : (
            <>
              {url && (
                <a href={url} target="_blank" rel="noreferrer" className={bouton}>
                  Ouvrir
                </a>
              )}
              {url && (
                <a href={url} download={licence.fileName} className={bouton}>
                  Télécharger
                </a>
              )}
              <button type="button" onClick={partager} className={bouton}>
                Partager
              </button>
              <button type="button" onClick={() => setConfirme(true)} className="rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-muted hover:border-red-400 hover:text-red-400">
                Supprimer
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const LIBELLE_SORTE: Record<SorteDocument, string> = { licence: "Licence", certificat: "Certificat médical" };

// Une case = une sorte de document (licence ou certificat médical) : ses fichiers en vignettes et le bouton d'ajout. On peut aussi y glisser des fichiers.
function CaseDocuments({
  cible,
  sorte,
  libelle,
  documents,
  facultatif,
  onAjoute,
  onOuvrir,
}: {
  cible: CibleLicence;
  sorte: SorteDocument;
  libelle?: string;
  documents: LicenceStockee[];
  facultatif?: boolean;
  // Rechargement après un ajout ou une suppression.
  onAjoute: () => void;
  onOuvrir: (l: LicenceStockee) => void;
}) {
  const champ = useRef<HTMLInputElement>(null);
  const [import_, setImport] = useState(false);
  const [survol, setSurvol] = useState(false);

  async function importer(fichiers: FileList | File[]) {
    if (fichiers.length === 0) return;
    setImport(true);
    try {
      for (const f of Array.from(fichiers)) await addLicence(cible, f, sorte);
      onAjoute();
    } finally {
      setImport(false);
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setSurvol(true);
      }}
      onDragLeave={() => setSurvol(false)}
      onDrop={(e) => {
        e.preventDefault();
        setSurvol(false);
        importer(e.dataTransfer.files);
      }}
      className={`flex flex-wrap items-center gap-2 rounded-md border p-2 transition-colors ${survol ? "border-accent-solid bg-accent-from/10" : "border-border-subtle bg-surface/50"}`}
    >
      <div className="min-w-[6.5rem] flex-1">
        <p className="text-xs font-semibold text-foreground">{libelle ?? LIBELLE_SORTE[sorte]}</p>
        {documents.length === 0 && !facultatif && (
          <p className="mt-1 inline-block rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">{sorte === "licence" ? "Manquante" : "Manquant"}</p>
        )}
      </div>
      {documents.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {documents.map((l) => (
            <Vignette key={l.id} licence={l} onOuvrir={() => onOuvrir(l)} onSupprime={onAjoute} />
          ))}
        </div>
      )}
      <input
        ref={champ}
        type="file"
        multiple
        accept={FORMATS_LICENCE}
        className="hidden"
        onChange={(e) => {
          if (e.target.files) importer(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={import_}
        onClick={() => champ.current?.click()}
        title={documents.length === 0 ? undefined : "Ajouter un autre fichier"}
        className="shrink-0 rounded-md bg-accent-solid px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {import_ ? "Import…" : documents.length === 0 ? "+ Ajouter" : "+"}
      </button>
    </div>
  );
}

// Une ligne = une gymnaste (ou toute l'équipe) avec ses cases de documents.
function LigneDocuments({ titre, sousTitre, children }: { titre: string; sousTitre?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-surface-alt/40 p-3 md:flex-row md:items-center">
      <div className="min-w-0 shrink-0 md:w-48">
        <p className="text-sm font-medium text-foreground">{titre}</p>
        {sousTitre && <p className="text-xs text-muted">{sousTitre}</p>}
      </div>
      <div className="grid flex-1 gap-2 sm:grid-cols-2">{children}</div>
    </div>
  );
}

// Export PDF d'une équipe (ou des individuelles) : licences, certificats médicaux, ou les deux, un document par page.
function ExportPdfDocuments({ groupe, licences, certificats, deux }: { groupe: string; licences: DocumentPdf[]; certificats: DocumentPdf[]; deux: DocumentPdf[] }) {
  const { informer } = useDialogues();
  const [enCours, setEnCours] = useState<string | null>(null);

  async function exporter(nom: string, documents: DocumentPdf[]) {
    setEnCours(nom);
    try {
      const { pdfDocuments } = await import("@/lib/pdf-licences");
      const { blob, nonIntegres } = await pdfDocuments(documents, `${nom} – ${groupe}`);
      telecharger(blob, nomFichierPdf(`${nom} - ${groupe}`));
      if (nonIntegres.length > 0)
        await informer(`Ces fichiers n’ont pas pu entrer dans le PDF (une page le signale à leur place) :\n${nonIntegres.map((n) => `• ${n}`).join("\n")}`, "PDF créé");
    } catch {
      await informer("La création du PDF a échoué.");
    } finally {
      setEnCours(null);
    }
  }

  const bouton = "rounded-md border border-border-strong px-2.5 py-1 text-xs font-medium text-foreground hover:border-accent-solid disabled:opacity-40 disabled:hover:border-border-strong";
  const choix: [string, string, DocumentPdf[]][] = [
    ["Licences", "Licences", licences],
    ["Certificats", "Certificats médicaux", certificats],
    ["Les deux", "Licences et certificats", deux],
  ];
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <span className="text-xs text-muted">{enCours ? "Création du PDF…" : "Exporter en PDF :"}</span>
      {choix.map(([libelle, nom, documents]) => (
        <button
          key={libelle}
          type="button"
          disabled={enCours !== null || documents.length === 0}
          onClick={() => exporter(nom, documents)}
          title={documents.length === 0 ? "Aucun document à exporter" : `${documents.length} document(s)`}
          className={bouton}
        >
          {libelle}
        </button>
      ))}
    </div>
  );
}

export default function Licences() {
  const [clubs, setClubs] = useState<Club[] | null>(null);
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [gymnastes, setGymnastes] = useState<Gymnaste[]>([]);
  const [licences, setLicences] = useState<LicenceStockee[]>([]);
  const [vue, setVue] = useState<Vue>("equipes");
  const [depliees, setDepliees] = useState<string[]>([]);
  const [recherche, setRecherche] = useState("");
  const [manquantes, setManquantes] = useState(false);
  // Licence ouverte en grand : son groupe (équipe ou individuelles) et sa position dans ce groupe.
  const [ouverte, setOuverte] = useState<{ groupe: string; index: number } | null>(null);

  async function chargerLicences() {
    setLicences(await toutesLesLicences());
  }

  useEffect(() => {
    (async () => {
      setEquipes(await getEquipes());
      setGymnastes(await getGymnastes());
      setLicences(await toutesLesLicences());
      setClubs(await getClubs());
    })();
    try {
      const d = JSON.parse(localStorage.getItem(CLE_DEPLIEES) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(d)) setDepliees(d.filter((x): x is string => typeof x === "string"));
    } catch {}
    const v = localStorage.getItem(CLE_VUE);
    if (v === "equipes" || v === "individuelles") setVue(v);
  }, []);

  function basculer(id: string) {
    setDepliees((d) => {
      const n = d.includes(id) ? d.filter((x) => x !== id) : [...d, id];
      localStorage.setItem(CLE_DEPLIEES, JSON.stringify(n));
      return n;
    });
  }

  function choisirVue(v: Vue) {
    setVue(v);
    localStorage.setItem(CLE_VUE, v);
  }

  const parCible = useMemo(() => {
    const m = new Map<string, LicenceStockee[]>();
    for (const l of licences) {
      const k = `${l.cible}|${sorteDe(l)}`;
      m.set(k, [...(m.get(k) ?? []), l]);
    }
    return m;
  }, [licences]);
  const de = (c: CibleLicence, sorte: SorteDocument = "licence") => parCible.get(`${cleCible(c)}|${sorte}`) ?? [];
  const possede = (g: Gymnaste, sorte: SorteDocument) => de({ genre: "gymnaste", id: g.id }, sorte).length > 0;

  const nomClub = (id: string) => clubs?.find((c) => c.id === id)?.nom ?? "Sans club";
  const rang = (e: Equipe) => equipes.filter((x) => x.clubId === e.clubId).findIndex((x) => x.id === e.id) + 1;
  const parNom = (a: Gymnaste, b: Gymnaste) => a.nom.localeCompare(b.nom, "fr") || a.prenom.localeCompare(b.prenom, "fr");
  const nomComplet = (g: Gymnaste) => `${g.prenom} ${g.nom}`;

  const equipesTriees = useMemo(() => [...equipes].sort((a, b) => a.nom.localeCompare(b.nom, "fr") || nomClub(a.clubId).localeCompare(nomClub(b.clubId), "fr")), [equipes, clubs]); // eslint-disable-line react-hooks/exhaustive-deps
  // Gymnastes qui ne sont dans aucune équipe : elles concourent en individuelle.
  const individuelles = useMemo(() => gymnastes.filter((g) => !equipes.some((e) => e.gymnasteIds.includes(g.id))).sort(parNom), [gymnastes, equipes]);

  const texte = recherche.trim().toLocaleLowerCase("fr");
  const garder = (g: Gymnaste) => (!texte || nomComplet(g).toLocaleLowerCase("fr").includes(texte)) && (!manquantes || !possede(g, "licence") || !possede(g, "certificat"));
  const avecLicence = gymnastes.filter((g) => possede(g, "licence")).length;
  const avecCertificat = gymnastes.filter((g) => possede(g, "certificat")).length;
  const documentsDe = (g: Gymnaste) => [
    ...de({ genre: "gymnaste", id: g.id }, "licence").map((licence) => ({ licence, titre: nomComplet(g) })),
    ...de({ genre: "gymnaste", id: g.id }, "certificat").map((licence) => ({ licence, titre: `${nomComplet(g)} · certificat médical` })),
  ];

  // Licences visibles, groupées par équipe (ou toutes les individuelles), dans l'ordre de la page :
  // la visionneuse ne défile que dans le groupe de la licence ouverte et s'arrête à sa dernière licence.
  const montrerEquipe = !texte && !manquantes;
  const groupes = new Map<string, ElementDefile[]>();
  if (vue === "equipes")
    for (const e of equipesTriees) {
      const visibles = e.gymnasteIds
        .map((id) => gymnastes.find((g) => g.id === id))
        .filter((g): g is Gymnaste => !!g)
        .sort(parNom)
        .filter(garder);
      groupes.set(e.id, [
        ...(montrerEquipe ? de({ genre: "equipe", id: e.id }).map((licence) => ({ licence, titre: `${e.nom} · toute l’équipe` })) : []),
        ...visibles.flatMap(documentsDe),
      ]);
    }
  else groupes.set("individuelles", individuelles.filter(garder).flatMap(documentsDe));
  const ouvrir = (groupe: string, titre: string) => (l: LicenceStockee) => {
    const i = (groupes.get(groupe) ?? []).findIndex((x) => x.licence.id === l.id && x.titre === titre);
    setOuverte(i >= 0 ? { groupe, index: i } : null);
  };
  // Documents d'un groupe pour l'export PDF : tous ses membres, sans tenir compte de la recherche ni du filtre.
  const documentsPdf = (membres: Gymnaste[], nomGroupe: string, equipe?: Equipe) => {
    const groupes = equipe ? de({ genre: "equipe", id: equipe.id }).map((fichier) => ({ fichier, titre: "Toute l’équipe", sousTitre: `${nomGroupe} · Licences` })) : [];
    const de2 = (g: Gymnaste, sorte: SorteDocument) =>
      de({ genre: "gymnaste", id: g.id }, sorte).map((fichier) => ({ fichier, titre: nomComplet(g), sousTitre: `${nomGroupe} · ${LIBELLE_SORTE[sorte]}` }));
    return {
      licences: [...groupes, ...membres.flatMap((g) => de2(g, "licence"))],
      certificats: membres.flatMap((g) => de2(g, "certificat")),
      deux: [...groupes, ...membres.flatMap((g) => [...de2(g, "licence"), ...de2(g, "certificat")])],
    };
  };
  // Les deux cases d'une gymnaste : licence et certificat médical.
  const casesGymnaste = (g: Gymnaste, groupe: string) => (
    <>
      <CaseDocuments cible={{ genre: "gymnaste", id: g.id }} sorte="licence" documents={de({ genre: "gymnaste", id: g.id }, "licence")} onAjoute={chargerLicences} onOuvrir={ouvrir(groupe, nomComplet(g))} />
      <CaseDocuments
        cible={{ genre: "gymnaste", id: g.id }}
        sorte="certificat"
        documents={de({ genre: "gymnaste", id: g.id }, "certificat")}
        onAjoute={chargerLicences}
        onOuvrir={ouvrir(groupe, `${nomComplet(g)} · certificat médical`)}
      />
    </>
  );
  // Après une suppression, on reste sur la licence suivante (ou la dernière).
  const defile = ouverte ? (groupes.get(ouverte.groupe) ?? []) : [];
  const indexOuvert = ouverte === null || defile.length === 0 ? null : Math.min(ouverte.index, defile.length - 1);

  return (
    <div className="min-h-screen">
      <header className="border-b border-border-subtle bg-surface/60 backdrop-blur">
        <div className="mx-auto max-w-[1600px] px-6 py-5">
          <Link href="/" className="accent-gradient-text text-sm font-medium">
            ← Accueil
          </Link>
          <h1 className="mt-1 text-xl font-bold text-foreground">
            <span className="accent-gradient-text">Licences</span>
          </h1>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className={`${onglets} w-full max-w-sm`}>
            <button type="button" onClick={() => choisirVue("equipes")} className={ongletBouton(vue === "equipes")}>
              Par équipe
            </button>
            <button type="button" onClick={() => choisirVue("individuelles")} className={ongletBouton(vue === "individuelles")}>
              Individuelles ({individuelles.length})
            </button>
          </div>
          {clubs !== null && gymnastes.length > 0 && (
            <p className="text-sm text-muted">
              <span className="font-semibold text-foreground">{avecLicence}</span> / {gymnastes.length} avec licence · <span className="font-semibold text-foreground">{avecCertificat}</span> / {gymnastes.length} avec certificat
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher une gymnaste…"
            className="w-full max-w-xs rounded border border-border-strong bg-surface-alt px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent-solid focus:outline-none"
          />
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={manquantes} onChange={(e) => setManquantes(e.target.checked)} className="accent-[var(--color-accent-solid)]" />
            Licence ou certificat manquant seulement
          </label>
        </div>
        <p className="text-xs text-muted">Photos (JPEG, PNG, HEIC…) ou PDF. Tu peux aussi glisser les fichiers sur une case. Licences et certificats restent sur cet appareil : la Sauvegarde sert à les transférer.</p>

        {clubs === null ? (
          <p className="text-sm text-muted">Chargement…</p>
        ) : gymnastes.length === 0 ? (
          <p className={vide}>Aucune gymnaste pour l’instant. Crée-en depuis l’accueil.</p>
        ) : vue === "equipes" ? (
          equipesTriees.length === 0 ? (
            <p className={vide}>Aucune équipe. Les gymnastes sans équipe sont dans « Individuelles ».</p>
          ) : (
            equipesTriees.map((e) => {
              const coul = couleurEquipe(e.nom, rang(e));
              const membres = e.gymnasteIds
                .map((id) => gymnastes.find((g) => g.id === id))
                .filter((g): g is Gymnaste => !!g)
                .sort(parNom);
              const visibles = membres.filter(garder);
              const nbAvec = membres.filter((g) => possede(g, "licence")).length;
              const nbCertificats = membres.filter((g) => possede(g, "certificat")).length;
              const pastilleCompte = (n: number) =>
                `rounded-full border px-2.5 py-0.5 text-xs font-medium ${n === membres.length && membres.length > 0 ? "border-green-500/40 bg-green-500/10 text-green-300" : "border-border-strong text-muted"}`;
              const cibleEquipe: CibleLicence = { genre: "equipe", id: e.id };
              if (visibles.length === 0 && !montrerEquipe) return null;
              // Pendant une recherche ou avec le filtre, les équipes concernées s'ouvrent d'elles-mêmes.
              const ouvert = !montrerEquipe || depliees.includes(e.id);
              return (
                <section key={e.id} className={`rounded-xl border ${coul.border} bg-surface`}>
                  <button
                    type="button"
                    onClick={() => basculer(e.id)}
                    aria-expanded={ouvert}
                    className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl p-4 text-left hover:bg-surface-alt/40"
                  >
                    <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                      <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 text-muted transition-transform ${ouvert ? "rotate-90" : ""}`} fill="currentColor" aria-hidden>
                        <path d="M7 4l6 6-6 6z" />
                      </svg>
                      <span className={`h-2.5 w-2.5 rounded-full ${coul.dot}`} />
                      <span className={coul.text}>{e.nom}</span>
                      <span className="text-sm font-normal text-muted">· {nomClub(e.clubId)}</span>
                    </h2>
                    <span className="flex flex-wrap gap-1.5">
                      <span className={pastilleCompte(nbAvec)}>
                        {nbAvec} / {membres.length} licences
                      </span>
                      <span className={pastilleCompte(nbCertificats)}>
                        {nbCertificats} / {membres.length} certificats
                      </span>
                    </span>
                  </button>
                  {ouvert && (
                  <div className="space-y-2 px-4 pb-4">
                    <ExportPdfDocuments groupe={`${e.nom} (${nomClub(e.clubId)})`} {...documentsPdf(membres, e.nom, e)} />
                    {montrerEquipe && (
                      <LigneDocuments titre="★ Toute l’équipe" sousTitre="Un fichier groupé, si tu en as un">
                        <CaseDocuments
                          cible={cibleEquipe}
                          sorte="licence"
                          libelle="Licences"
                          documents={de(cibleEquipe)}
                          facultatif
                          onAjoute={chargerLicences}
                          onOuvrir={ouvrir(e.id, `${e.nom} · toute l’équipe`)}
                        />
                      </LigneDocuments>
                    )}
                    {membres.length === 0 && <p className="text-sm text-muted">Aucune gymnaste dans cette équipe.</p>}
                    {visibles.map((g) => (
                      <LigneDocuments key={g.id} titre={nomComplet(g)} sousTitre={g.anneeNaissance ? `Née en ${g.anneeNaissance}` : undefined}>
                        {casesGymnaste(g, e.id)}
                      </LigneDocuments>
                    ))}
                  </div>
                  )}
                </section>
              );
            })
          )
        ) : individuelles.length === 0 ? (
          <p className={vide}>Toutes les gymnastes sont dans une équipe : leurs licences sont dans « Par équipe ».</p>
        ) : (
          <section className="space-y-2 rounded-xl border border-border-subtle bg-surface p-4">
            <ExportPdfDocuments groupe="Individuelles" {...documentsPdf(individuelles, "Individuelle")} />
            {individuelles.filter(garder).map((g) => (
              <LigneDocuments key={g.id} titre={nomComplet(g)} sousTitre={`${nomClub(g.clubId)}${g.anneeNaissance ? ` · née en ${g.anneeNaissance}` : ""}`}>
                {casesGymnaste(g, "individuelles")}
              </LigneDocuments>
            ))}
            {individuelles.filter(garder).length === 0 && <p className="text-sm text-muted">Aucune gymnaste ne correspond.</p>}
          </section>
        )}
      </main>
      {indexOuvert !== null && (
        <Visionneuse liste={defile} index={indexOuvert} onIndex={(i) => setOuverte((o) => (o ? { ...o, index: i } : o))} onFermer={() => setOuverte(null)} onSupprime={chargerLicences} />
      )}
    </div>
  );
}
