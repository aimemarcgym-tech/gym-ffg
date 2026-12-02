// Matériel du niveau de pratique Fédéral (GAF) : hauteurs des agrès et tapis.
// Sources : règlement technique GAM-GAF 2026-2027, p. 68 (« Homologation tapis de gymnastique FFGym, niveau de pratique Fédéral »,
// lue sur le schéma), et brochure des programmes FFGym 2026-2027 (réglementation matérielle du Fédéral A).

const HAUTEURS = [
  { agres: "Saut", element: "Table de saut", valeur: "1,25 m du sol", tolerance: "± 1 cm" },
  { agres: "Barres asymétriques", element: "Barre supérieure", valeur: "2,55 m du sol", tolerance: "± 1 cm" },
  { agres: "Barres asymétriques", element: "Barre inférieure", valeur: "1,75 m du sol", tolerance: "± 1 cm" },
  {
    agres: "Barres asymétriques",
    element: "Écartement entre les barres",
    valeur: "1,81 m",
    tolerance: "tolérance indiquée : 1,82 m",
  },
  { agres: "Poutre", element: "Poutre", valeur: "1,25 m du sol", tolerance: "± 1 cm" },
];

const TAPIS = [
  {
    agres: "Saut",
    texte:
      "Tapis de réception de 20 cm d’épaisseur, 6 m × 2 m, obligatoire. Marquage à 0,95 m et 1,50 m. Course d’élan de 25 m au maximum.",
  },
  {
    agres: "Barres asymétriques",
    texte: "Tapis de 20 cm d’épaisseur. Surtapis de 10 cm (4 m × 2 m) obligatoire.",
  },
  {
    agres: "Poutre",
    texte: "Tapis de 20 cm d’épaisseur. Surtapis de 10 cm (4 m × 2 m) obligatoire.",
  },
  { agres: "Sol", texte: "Praticable dynamique de 14 m × 14 m, aire d’évolution de 12 m × 12 m." },
];

const carte = "rounded-lg border border-border-subtle bg-surface";

export default function MaterielFederal() {
  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-base font-semibold text-foreground">Hauteur des agrès</h3>
        <div className={`${carte} mt-3 overflow-x-auto`}>
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="px-4 py-2 font-normal">Agrès</th>
                <th className="px-4 py-2 font-normal">Élément</th>
                <th className="px-4 py-2 font-normal">Mesure</th>
                <th className="px-4 py-2 font-normal">Tolérance</th>
              </tr>
            </thead>
            <tbody>
              {HAUTEURS.map((h) => (
                <tr key={h.agres + h.element} className="border-t border-border-subtle">
                  <td className="px-4 py-2 text-foreground">{h.agres}</td>
                  <td className="px-4 py-2 text-muted">{h.element}</td>
                  <td className="px-4 py-2 font-semibold text-foreground">{h.valeur}</td>
                  <td className="px-4 py-2 text-muted">{h.tolerance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="text-base font-semibold text-foreground">Tapis et aires</h3>
        <ul className="mt-2 space-y-1">
          {TAPIS.map((t) => (
            <li key={t.agres} className="text-sm text-muted">
              · <span className="font-semibold text-foreground">{t.agres} :</span> {t.texte}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="text-base font-semibold text-foreground">Tremplins (Fédéral A)</h3>
        <ul className="mt-2 space-y-1">
          <li className="text-sm text-muted">
            · Tremplin aux normes FIG ou trampo-tremp. Il est interdit de modifier la hauteur du trampo-tremp : il se place à la
            graduation du 3<sup>e</sup> trou, la plus haute.
          </li>
          <li className="text-sm text-muted">· Barres asymétriques et poutre : 1 ou 2 tremplins autorisés.</li>
        </ul>
      </section>

      <p className="text-xs text-muted">
        Sources : règlement technique GAM-GAF 2026-2027 (p. 68, niveau de pratique Fédéral, valeurs lues sur le schéma) et brochure des
        programmes FFGym 2026-2027. Le schéma concerne le niveau Fédéral en général, sans distinguer A, A2, A3 ou B ; pour le Fédéral A,
        la brochure des programmes renvoie à ce règlement. Rien n’est écrit dans la brochure technique régionale CRIFGYM.
      </p>
    </div>
  );
}
