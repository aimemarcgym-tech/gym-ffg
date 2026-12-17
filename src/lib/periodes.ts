// Périodes du bilan des présences. Les dates sont des chaînes AAAA-MM-JJ en heure locale.
// L'année est la saison sportive : du 1er septembre au 31 août. 1er semestre : septembre à février ; 2e : mars à août.

export type Echelle = "semaine" | "mois" | "semestre" | "saison" | "libre";

export interface Periode {
  du: string;
  au: string;
  libelle: string;
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const lire = (s: string) => new Date(s + "T00:00:00");
const finDuMois = (a: number, m: number) => new Date(a, m + 1, 0);
const nomMois = (d: Date, opts: Intl.DateTimeFormatOptions = { month: "long", year: "numeric" }) => {
  const t = d.toLocaleDateString("fr-FR", opts);
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function aujourdHui(): string {
  return iso(new Date());
}

// Année de début de la saison qui contient cette date (septembre 2026 → 2026, mars 2027 → 2026).
const debutSaison = (d: Date) => (d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1);

export function periodeDe(echelle: Exclude<Echelle, "libre">, ref: string): Periode {
  const d = lire(ref);
  if (echelle === "semaine") {
    const lundi = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    const dimanche = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + 6);
    const memeMois = lundi.getMonth() === dimanche.getMonth();
    const debut = lundi.toLocaleDateString("fr-FR", memeMois ? { day: "numeric" } : { day: "numeric", month: "long" });
    const fin = dimanche.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
    return { du: iso(lundi), au: iso(dimanche), libelle: `Semaine du ${debut} au ${fin}` };
  }
  if (echelle === "mois") {
    return { du: iso(new Date(d.getFullYear(), d.getMonth(), 1)), au: iso(finDuMois(d.getFullYear(), d.getMonth())), libelle: nomMois(d) };
  }
  const a = debutSaison(d);
  if (echelle === "saison") return { du: `${a}-09-01`, au: `${a + 1}-08-31`, libelle: `Saison ${a}-${a + 1}` };
  const premier = d.getMonth() >= 8 || d.getMonth() <= 1;
  return premier
    ? { du: `${a}-09-01`, au: iso(finDuMois(a + 1, 1)), libelle: `1er semestre ${a}-${a + 1} (septembre à février)` }
    : { du: `${a + 1}-03-01`, au: `${a + 1}-08-31`, libelle: `2e semestre ${a}-${a + 1} (mars à août)` };
}

// Date de référence de la période précédente (sens -1) ou suivante (+1).
export function decaler(echelle: Exclude<Echelle, "libre">, ref: string, sens: 1 | -1): string {
  const d = lire(ref);
  if (echelle === "semaine") return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * sens));
  const mois = echelle === "mois" ? 1 : echelle === "semestre" ? 6 : 12;
  return iso(new Date(d.getFullYear(), d.getMonth() + mois * sens, 1));
}

// Découpage d'une période pour suivre l'évolution : les semaines d'un mois, les mois d'un semestre ou d'une saison.
export function sousPeriodes(echelle: Echelle, p: Periode): Periode[] {
  const out: Periode[] = [];
  if (echelle === "mois") {
    let lundi = lire(p.du);
    lundi = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() - ((lundi.getDay() + 6) % 7));
    while (iso(lundi) <= p.au) {
      const dimanche = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + 6);
      const du = iso(lundi) < p.du ? p.du : iso(lundi);
      const au = iso(dimanche) > p.au ? p.au : iso(dimanche);
      out.push({ du, au, libelle: `${lire(du).getDate()}-${lire(au).getDate()}` });
      lundi = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + 7);
    }
  } else if (echelle === "semestre" || echelle === "saison") {
    let d = lire(p.du);
    while (iso(d) <= p.au) {
      out.push({ du: iso(d), au: iso(finDuMois(d.getFullYear(), d.getMonth())), libelle: d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "") });
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
  }
  return out;
}

export function libelleLibre(du: string, au: string): string {
  const f = (s: string) => lire(s).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  return du && au ? `Du ${f(du)} au ${f(au)}` : du ? `Depuis le ${f(du)}` : au ? `Jusqu’au ${f(au)}` : "Toutes les dates";
}
