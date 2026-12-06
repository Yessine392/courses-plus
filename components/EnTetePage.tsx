"use client";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

/** En-tête collant des pages secondaires (titre + retour). */
export function EnTetePage({ titre, retour = false, droite }: { titre: string; retour?: boolean; droite?: React.ReactNode }) {
  const router = useRouter();
  return (
    <div className="pt-securite verre sticky top-0 z-30 -mx-0 mb-4 flex min-h-16 items-center gap-2 rounded-b-[24px] px-3 pb-3">
      {retour && (
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
          className="grid size-11 place-items-center rounded-full hover:bg-bordure"
          aria-label="Retour"
        >
          <ChevronLeft aria-hidden className="size-6" />
        </button>
      )}
      <h1 className={`flex-1 text-xl font-bold tracking-tight ${retour ? "" : "pl-2"}`}>{titre}</h1>
      {droite}
    </div>
  );
}
