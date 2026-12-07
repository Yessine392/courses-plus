"use client";
/**
 * « Mes critères » : choisis une fois, enregistrés uniquement sur ce téléphone.
 */
import { Check, Info } from "lucide-react";
import { ALLERGENES } from "@/lib/allergenes";
import { useCriteres } from "@/lib/hooks";
import { ADDITIFS_SUGGERES, enregistrerCriteres, type Criteres } from "@/lib/preferences";
import { EnTetePage } from "./EnTetePage";
import { Section } from "./Section";

function Interrupteur({ id, libelle, aide, actif, changer }: { id: string; libelle: string; aide?: string; actif: boolean; changer: (v: boolean) => void }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 py-2">
      <label htmlFor={id} className="flex-1">
        <span className="font-medium">{libelle}</span>
        {aide && <span className="block text-sm text-doux">{aide}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={actif}
        onClick={() => changer(!actif)}
        className={`relative h-8 w-[3.25rem] shrink-0 rounded-full transition-colors ${actif ? "aurore" : "bg-bordure"}`}
      >
        <span className={`absolute left-0 top-1 size-6 rounded-full bg-white shadow transition-transform ${actif ? "translate-x-[1.4rem]" : "translate-x-1"}`} />
        <span className="sr-only">{actif ? "activé" : "désactivé"}</span>
      </button>
    </div>
  );
}

function Puce({ libelle, actif, basculer }: { libelle: string; actif: boolean; basculer: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      onClick={basculer}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors ${
        actif ? "border-transparent bg-accent text-white dark:text-[#06222a]" : "border-bordure bg-surface-pleine"
      }`}
    >
      {actif && <Check aria-hidden className="size-4" strokeWidth={3} />}
      {libelle}
    </button>
  );
}

export function MesCriteres() {
  const c = useCriteres();
  const maj = (partiel: Partial<Criteres>) => enregistrerCriteres({ ...c, ...partiel });
  const basculer = (liste: string[], tag: string) => (liste.includes(tag) ? liste.filter((t) => t !== tag) : [...liste, tag]);

  return (
    <div className="space-y-3 px-3">
      <EnTetePage titre="Mes critères" />
      <p className="flex gap-2 rounded-[20px] bg-accent-doux p-4 text-sm">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
        <span>
          Vos choix restent uniquement sur ce téléphone. Chaque fiche indiquera « Compatible » ou ce qui pose question. En cas
          d&apos;allergie, l&apos;étiquette du produit fait foi.
        </span>
      </p>

      <Section titre="Allergies et intolérances" id="titre-allergies">
        <div className="flex flex-wrap gap-2">
          {ALLERGENES.filter((a) => a.tag !== "en:gluten").map((a) => (
            <Puce key={a.tag} libelle={a.nom} actif={c.allergies.includes(a.tag)} basculer={() => maj({ allergies: basculer(c.allergies, a.tag) })} />
          ))}
        </div>
        <div className="mt-3 divide-y divide-bordure">
          <Interrupteur id="sans-gluten" libelle="Sans gluten" actif={c.sansGluten} changer={(v) => maj({ sansGluten: v })} />
          <Interrupteur
            id="traces"
            libelle="Tenir compte des traces"
            aide="Signaler aussi « peut contenir des traces de… »"
            actif={c.prendreEnCompteTraces}
            changer={(v) => maj({ prendreEnCompteTraces: v })}
          />
        </div>
      </Section>

      <Section titre="Alimentation" id="titre-regime">
        <div className="divide-y divide-bordure">
          <Interrupteur id="vegetarien" libelle="Végétarien" actif={c.vegetarien || c.vegan} changer={(v) => maj({ vegetarien: v, vegan: v ? c.vegan : false })} />
          <Interrupteur id="vegan" libelle="Végan" actif={c.vegan} changer={(v) => maj({ vegan: v })} />
          <Interrupteur id="palme" libelle="Éviter l'huile de palme" actif={c.sansHuileDePalme} changer={(v) => maj({ sansHuileDePalme: v })} />
          <Interrupteur
            id="ultra"
            libelle="Éviter les produits ultra-transformés"
            aide="Groupe NOVA 4"
            actif={c.eviterUltraTransformes}
            changer={(v) => maj({ eviterUltraTransformes: v })}
          />
        </div>
      </Section>

      <Section titre="Additifs à éviter" id="titre-additifs-evites">
        <p className="mb-3 text-sm text-doux">Tous ces additifs sont autorisés en Europe. Cochez ceux que vous préférez éviter, pour vos propres raisons.</p>
        <div className="flex flex-wrap gap-2">
          {ADDITIFS_SUGGERES.map((a) => (
            <Puce key={a.tag} libelle={a.nom} actif={c.additifsEvites.includes(a.tag)} basculer={() => maj({ additifsEvites: basculer(c.additifsEvites, a.tag) })} />
          ))}
        </div>
      </Section>

      <Section titre="Cosmétiques" id="titre-cosmetiques">
        <div className="divide-y divide-bordure">
          <Interrupteur
            id="parfums"
            libelle="Signaler les parfums allergisants"
            aide="Les 26 parfums que la réglementation européenne oblige à nommer"
            actif={c.eviterParfumsAllergisants}
            changer={(v) => maj({ eviterParfumsAllergisants: v })}
          />
        </div>
      </Section>

      <Section titre="Scan" id="titre-scan">
        <div className="divide-y divide-bordure">
          <Interrupteur id="son" libelle="Son discret à la détection" actif={c.son} changer={(v) => maj({ son: v })} />
          <Interrupteur id="vibration" libelle="Vibration à la détection" aide="Sur Android uniquement" actif={c.vibration} changer={(v) => maj({ vibration: v })} />
        </div>
      </Section>
    </div>
  );
}
