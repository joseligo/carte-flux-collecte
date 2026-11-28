/**
 * config.js – Paramètres d'affichage de la carte animée des flux de collecte.
 *
 * Ce fichier ne contient QUE des réglages de présentation : libellés,
 * couleurs, seuils, vitesses, dimensions. Toutes les données métier
 * (sites, capacités, parcelles, dates de récolte, tonnages) viennent
 * des fichiers de data/ décrits dans docs/contrat-donnees.md.
 *
 * Chargé comme module ES : import { CULTURES, ... } from './config.js';
 */

// ---------------------------------------------------------------------------
// 1. Source des données
// ---------------------------------------------------------------------------

/** Source utilisée par chargerDonnees() : 'json' (d'autres viendront : 'demo', 'supabase'). */
export const SOURCE_DONNEES = 'json';

/** Dossier des fichiers de données, relatif à index.html. */
export const DOSSIER_DONNEES = 'data/';

/** Version du contrat de données attendue ; un fichier d'une autre version est refusé. */
export const VERSION_CONTRAT = 1;

// ---------------------------------------------------------------------------
// 2. Cultures collectées
// ---------------------------------------------------------------------------

/**
 * Cultures affichées, indexées par code RPG (code_cultu).
 * L'ordre des clés est l'ordre des parts dans les camemberts et dans la légende
 * (ordre chronologique de récolte).
 *
 * Liste validée le 28/11 : 12 cultures récoltées, campagne 2026.
 * Les couleurs sont regroupées par famille (orges, avoines, légumineuses…)
 * pour rester lisibles malgré le nombre de parts. Elles évitent l'orange
 * (ventes au port), le gris (transferts au silo) et le rouge (alerte).
 *
 * Une parcelle dont le code_cultu n'est pas dans cette liste (prairies,
 * betterave, jachère, bordures…) est dessinée comme « hors collecte »
 * (style .parcelle--hors-collecte du CSS).
 */
export const CULTURES = Object.freeze({
  ORH: { libelle: "Orge d'hiver",          couleur: '#E3B95A' },
  CZH: { libelle: "Colza d'hiver",         couleur: '#EDE04A' },
  ORP: { libelle: 'Orge de printemps',     couleur: '#F0D58C' },
  PPR: { libelle: 'Pois de printemps',     couleur: '#A7C96A' },
  AVH: { libelle: "Avoine d'hiver",        couleur: '#B8A88A' },
  AVP: { libelle: 'Avoine de printemps',   couleur: '#D6CBB2' },
  LIF: { libelle: 'Lin fibres',            couleur: '#6F8FC9' },
  BTH: { libelle: "Blé tendre d'hiver",    couleur: '#B9822C' },
  FVL: { libelle: "Féverole d'hiver",      couleur: '#3F6E3A' },
  FVP: { libelle: 'Féverole de printemps', couleur: '#6A9A55' },
  TRN: { libelle: 'Tournesol',             couleur: '#C98F00' },
  MIS: { libelle: 'Maïs grain',            couleur: '#A1503A' },
});

/** Liste ordonnée des codes, pratique pour les boucles. */
export const CODES_CULTURES = Object.freeze(Object.keys(CULTURES));

// ---------------------------------------------------------------------------
// 3. Alerte de capacité
// ---------------------------------------------------------------------------

/*
 * L'alerte s'applique à tout site dont la capacite est renseignée
 * (dépôts, teillage) ; capacite = null → pas d'alerte (silo, port).
 */

/** Taux de remplissage à partir duquel le site passe en vigilance (contour pointillé). */
export const SEUIL_VIGILANCE = 0.9;

/** Taux de remplissage à partir duquel le site est saturé (contour plein, pulsation, surplus affiché). */
export const SEUIL_SATURATION = 1.0;

// ---------------------------------------------------------------------------
// 4. Animation
// ---------------------------------------------------------------------------

/** Vitesse de lecture : nombre de jours de campagne joués par seconde. */
export const JOURS_PAR_SECONDE = 2;

/**
 * Durée d'un trajet, en fraction de journée.
 * Une benne partie à t arrive à t + DUREE_TRAJET_BENNE (le stock, lui,
 * est compté en fin de journée, cf. contrat § 6).
 */
export const DUREE_TRAJET_BENNE = 0.15;
export const DUREE_TRAJET_CAMION = 0.25;

// ---------------------------------------------------------------------------
// 5. Carte
// ---------------------------------------------------------------------------

/** Dimensions du dessin SVG (viewBox) ; la carte s'adapte ensuite à la largeur de la page. */
export const LARGEUR_CARTE = 900;
export const HAUTEUR_CARTE = 600;

/** Marge intérieure (px) entre l'emprise des données et le bord du SVG. */
export const MARGE_CARTE = 30;

/**
 * Rayon (px) du camembert le plus gros possible, atteint par le plus gros
 * stock de la campagne, tous sites confondus (dépôts, silo, teillage).
 * Les rayons suivent la racine carrée du tonnage, pour que la SURFACE
 * du disque soit proportionnelle au stock. Une seule échelle pour tous
 * les sites : les tailles restent comparables entre elles.
 */
export const RAYON_MAX_SITE = 45;

/** Rayon (px) en dessous duquel un site non vide n'est pas dessiné plus petit (reste visible). */
export const RAYON_MIN_SITE = 4;

/** Épaisseur maximale (px) d'un trait de flux, atteinte pour le plus gros débit de la campagne. */
export const EPAISSEUR_MAX_FLUX = 12;
