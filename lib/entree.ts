"use client";
/**
 * Animations d'entrée (apparition, remplissage) : actives par défaut.
 * Désactivées pour une fiche rendue par le serveur, afin que le contenu soit
 * visible tout de suite, sans attendre le chargement des animations.
 */
import { createContext, useContext } from "react";

export const EntreeAnimee = createContext(true);
export const useEntreeAnimee = () => useContext(EntreeAnimee);
