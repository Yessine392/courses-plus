import { describe, expect, it } from "vitest";
import { normaliserPrix } from "@/lib/off";
import { prixMedian } from "@/lib/prix";
import type { PrixReleve } from "@/lib/types";

const releve = (prix: number, promo = false): PrixReleve => ({ prix, devise: "EUR", date: "2026-11-01", promo, magasin: null, ville: null, pays: "FR", enLigne: false });

describe("prix", () => {
  it("normalise un relevé Open Prices (forme réelle de l'API)", () => {
    const r = normaliserPrix({
      price: 3.49,
      currency: "EUR",
      date: "2026-10-02",
      price_is_discounted: false,
      location: { type: "OSM", osm_name: "Carrefour Market", osm_brand: "Carrefour Market", osm_address_city: "Lyon", osm_address_country_code: "FR" },
    });
    expect(r).toEqual({ prix: 3.49, devise: "EUR", date: "2026-10-02", promo: false, magasin: "Carrefour Market", ville: "Lyon", pays: "FR", enLigne: false });
    expect(normaliserPrix({ price: null, currency: "EUR", date: "2026-10-02" })).toBeNull();
  });

  it("calcule la médiane hors promotions quand c'est possible", () => {
    expect(prixMedian([releve(3), releve(4), releve(5), releve(1, true)])).toBe(4);
    expect(prixMedian([releve(2), releve(3)])).toBe(2.5);
    expect(prixMedian([])).toBeNull();
  });
});
