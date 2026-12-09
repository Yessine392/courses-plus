"use client";
import { WifiOff } from "lucide-react";
import { useEnLigne } from "@/lib/hooks";
import { useT } from "@/lib/langue";

/** Bandeau discret quand le téléphone n'a plus de réseau. */
export function BandeauHorsLigne() {
  const t = useT();
  const enLigne = useEnLigne();
  if (enLigne) return null;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] z-40 flex justify-center px-3">
      <p className="verre-fort flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shadow-douce">
        <WifiOff aria-hidden className="size-4" />{t("Hors ligne : historique, favoris et liste restent disponibles.")}</p>
    </div>
  );
}
