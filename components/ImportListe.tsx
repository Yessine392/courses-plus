"use client";
/** Liste reçue par lien ou code QR : aperçu, puis ajout à sa propre liste. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListPlus, Unlink } from "lucide-react";
import { ajouterArticle, lireListe } from "@/lib/db";
import { decoderListe, type ArticlePartage } from "@/lib/partage";
import { EnTetePage } from "./EnTetePage";
import { classeBoutonPrincipal, classeBoutonSecondaire, EtatMessage } from "./EtatMessage";

export function ImportListe() {
  const router = useRouter();
  const [articles, setArticles] = useState<ArticlePartage[] | null | "abime">(null);
  const [ajout, setAjout] = useState(false);

  useEffect(() => {
    const code = new URLSearchParams(window.location.hash.slice(1)).get("l");
    void (code ? decoderListe(code) : Promise.resolve(null)).then((a) => setArticles(a ?? "abime"));
  }, []);

  const ajouter = async () => {
    if (!Array.isArray(articles)) return;
    setAjout(true);
    const existants = new Set((await lireListe()).filter((a) => !a.coche).map((a) => a.libelle.toLocaleLowerCase("fr")));
    for (const a of articles) {
      if (!a.code && existants.has(a.libelle.toLocaleLowerCase("fr"))) continue;
      await ajouterArticle(a);
    }
    router.push("/liste");
  };

  return (
    <div className="min-h-[100dvh] px-3">
      <EnTetePage titre="Liste reçue" retour />
      {articles === null ? (
        <div aria-busy="true" className="h-40 animate-pulse rounded-[24px] bg-bordure" />
      ) : articles === "abime" || articles.length === 0 ? (
        <EtatMessage
          icone={<Unlink aria-hidden className="size-8" />}
          titre="Ce lien de liste est incomplet"
          actions={
            <Link href="/liste" className={classeBoutonSecondaire}>
              Voir ma liste
            </Link>
          }
        >
          Demandez à la personne de vous renvoyer le lien, ou de vous montrer à nouveau le code QR.
        </EtatMessage>
      ) : (
        <>
          <p className="mb-3 px-1 text-doux">
            {articles.length} article{articles.length > 1 ? "s" : ""} à ajouter à votre liste. Les articles déjà présents ne sont pas
            ajoutés deux fois.
          </p>
          <ul className="mb-4 space-y-1.5">
            {articles.map((a, i) => (
              <li key={`${a.libelle}-${i}`} className="rounded-[18px] border border-bordure bg-surface-pleine px-4 py-3 font-medium">
                {a.libelle}
              </li>
            ))}
          </ul>
          <button type="button" className={`${classeBoutonPrincipal} w-full`} onClick={() => void ajouter()} disabled={ajout}>
            <ListPlus aria-hidden className="size-5" /> Ajouter à ma liste
          </button>
        </>
      )}
    </div>
  );
}
