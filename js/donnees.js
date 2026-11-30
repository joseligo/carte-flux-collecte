/**
 * donnees.js – Point d'entrée unique pour charger les données de la carte.
 *
 * Enchaînement :
 *   1. choisir la source (json aujourd'hui ; demo, supabase plus tard) ;
 *   2. la source LIT les 4 contenus bruts (snake_case, cf. contrat) ;
 *   3. ce module VÉRIFIE l'enveloppe (version, campagne, tableaux présents),
 *      CONVERTIT les clés en camelCase et construit les INDEX par code.
 *
 * Les contrôles métier (références, stocks ≥ 0, fin de campagne, dates)
 * sont faits à l'export Python (contrat § 7) et ne sont pas refaits ici.
 *
 * Chargé comme module ES : import { chargerDonnees, afficherErreur } from './donnees.js';
 */

import { SOURCE_DONNEES, DOSSIER_DONNEES, VERSION_CONTRAT } from './config.js';
import * as sourceJson from './sources/source-json.js';

// ---------------------------------------------------------------------------
// 1. Sources disponibles
// ---------------------------------------------------------------------------

/**
 * Sources connues, indexées par le nom utilisé dans SOURCE_DONNEES.
 * Chaque source expose lire(dossier) → { referentiel, parcelles, apports, mouvements }.
 * Pour en ajouter une : l'importer ci-dessus et l'inscrire ici.
 */
const SOURCES = Object.freeze({
  json: sourceJson,
});

/** Tableaux attendus dans chaque contenu (noms du contrat, en snake_case). */
const TABLEAUX_ATTENDUS = Object.freeze({
  referentiel: ['sites', 'exploitations'],
  parcelles:   ['features'],
  apports:     ['apports'],
  mouvements:  ['mouvements'],
});

// ---------------------------------------------------------------------------
// 2. Point d'entrée
// ---------------------------------------------------------------------------

/**
 * Charge, vérifie et prépare les données de la campagne.
 *
 * @param {object} [options]
 * @param {string} [options.source]   Nom de la source (défaut : SOURCE_DONNEES).
 * @param {string} [options.dossier]  Dossier des fichiers (défaut : DOSSIER_DONNEES).
 * @returns {Promise<{
 *   campagne: number, genereLe: string,
 *   sites: object[],         sitesParCode: Map<string, object>,
 *   exploitations: object[], exploitationsParCode: Map<string, object>,
 *   parcelles: object[],     parcellesParId: Map<string, object>,
 *   apports: object[],       mouvements: object[]
 * }>}
 * @throws {Error} Message en français, prêt à être affiché avec afficherErreur().
 */
export async function chargerDonnees({
  source = SOURCE_DONNEES,
  dossier = DOSSIER_DONNEES,
} = {}) {
  const lecteur = SOURCES[source];
  if (!lecteur) {
    throw new Error(
      `Source de données inconnue : « ${source} » ` +
      `(sources disponibles : ${Object.keys(SOURCES).join(', ')}).`
    );
  }

  const brut = await lecteur.lire(dossier);
  const { campagne, genereLe } = verifierEnveloppes(brut);
  const donnees = versCamelCase(brut);

  const sites = donnees.referentiel.sites;
  const exploitations = donnees.referentiel.exploitations;
  const parcelles = donnees.parcelles.features;

  return {
    campagne,
    genereLe,
    sites,
    sitesParCode:         indexer(sites, (s) => s.codeSite, 'site'),
    exploitations,
    exploitationsParCode: indexer(exploitations, (e) => e.codeExpl, 'exploitation'),
    parcelles,
    parcellesParId:       indexer(parcelles, (p) => p.properties.idParcelle, 'parcelle'),
    apports:    trierParDateEtBon(donnees.apports.apports, 'dateApport'),
    mouvements: trierParDateEtBon(donnees.mouvements.mouvements, 'dateMouvement'),
  };
}

// ---------------------------------------------------------------------------
// 3. Vérification de l'enveloppe
// ---------------------------------------------------------------------------

/**
 * Vérifie les 4 enveloppes : même version que VERSION_CONTRAT,
 * même campagne partout, tableaux attendus présents.
 * Travaille sur les contenus bruts (clés snake_case).
 *
 * @param {object} brut  Résultat de source.lire().
 * @returns {{campagne: number, genereLe: string}}
 *          genereLe = la date de génération la plus ancienne des 4 fichiers
 *          (les données sont au moins aussi récentes que cette date).
 */
function verifierEnveloppes(brut) {
  const campagnes = new Set();
  const datesGeneration = [];

  for (const [nom, tableaux] of Object.entries(TABLEAUX_ATTENDUS)) {
    const contenu = brut[nom];
    // Le GeoJSON range ses métadonnées dans "metadata" (contrat § 1).
    const enveloppe = nom === 'parcelles' ? contenu?.metadata : contenu;

    if (!enveloppe || typeof enveloppe !== 'object') {
      throw new Error(`Données « ${nom} » : métadonnées absentes (version, campagne).`);
    }
    if (enveloppe.version !== VERSION_CONTRAT) {
      throw new Error(
        `Données « ${nom} » : version ${enveloppe.version ?? 'absente'} ` +
        `au lieu de ${VERSION_CONTRAT}. Relancez l'export ou mettez la page à jour.`
      );
    }
    for (const tableau of tableaux) {
      if (!Array.isArray(contenu[tableau])) {
        throw new Error(`Données « ${nom} » : tableau « ${tableau} » absent.`);
      }
    }

    campagnes.add(enveloppe.campagne);
    if (enveloppe.genere_le) datesGeneration.push(enveloppe.genere_le);
  }

  if (campagnes.size > 1) {
    throw new Error(
      `Les fichiers ne portent pas tous sur la même campagne ` +
      `(${[...campagnes].join(', ')}). Relancez l'export complet.`
    );
  }

  // Dates ISO : l'ordre alphabétique est l'ordre chronologique.
  datesGeneration.sort();
  return { campagne: [...campagnes][0], genereLe: datesGeneration[0] ?? null };
}

// ---------------------------------------------------------------------------
// 4. Préparation : camelCase, index, tri
// ---------------------------------------------------------------------------

/**
 * Renomme récursivement toutes les clés snake_case en camelCase
 * (code_site_depart → codeSiteDepart). Les valeurs ne changent pas.
 * La géométrie GeoJSON n'est pas affectée (type, coordinates : pas de « _ »).
 *
 * @param {*} valeur  Objet, tableau ou valeur simple.
 * @returns {*} Copie convertie.
 */
function versCamelCase(valeur) {
  if (Array.isArray(valeur)) {
    return valeur.map(versCamelCase);
  }
  if (valeur !== null && typeof valeur === 'object') {
    return Object.fromEntries(
      Object.entries(valeur).map(([cle, v]) => [
        cle.replace(/_([a-z0-9])/g, (_, lettre) => lettre.toUpperCase()),
        versCamelCase(v),
      ])
    );
  }
  return valeur;
}

/**
 * Construit une Map code → élément. Refuse les doublons, qui feraient
 * disparaître un élément sans bruit.
 *
 * @param {object[]} elements
 * @param {(e: object) => string} lireCode  Renvoie l'identifiant d'un élément.
 * @param {string} nature  Mot utilisé dans le message d'erreur.
 * @returns {Map<string, object>}
 */
function indexer(elements, lireCode, nature) {
  const index = new Map();
  for (const element of elements) {
    const code = lireCode(element);
    if (index.has(code)) {
      throw new Error(`Identifiant de ${nature} en double : « ${code} ».`);
    }
    index.set(code, element);
  }
  return index;
}

/**
 * Renvoie une copie triée par date puis par numéro de bon (contrat § 6).
 * L'export trie déjà ; ce tri protège contre une autre source moins rigoureuse.
 *
 * @param {object[]} lignes
 * @param {string} champDate  'dateApport' ou 'dateMouvement'.
 * @returns {object[]}
 */
function trierParDateEtBon(lignes, champDate) {
  const comparer = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  return [...lignes].sort(
    (a, b) => comparer(a[champDate], b[champDate]) || comparer(a.numBon, b.numBon)
  );
}

// ---------------------------------------------------------------------------
// 5. Affichage d'une erreur
// ---------------------------------------------------------------------------

/**
 * Remplace le contenu d'un conteneur par un message d'erreur (.message-erreur)
 * et garde le détail technique dans la console.
 *
 * @param {HTMLElement} conteneur  Zone où afficher le message (ex. la carte).
 * @param {Error|string} erreur
 */
export function afficherErreur(conteneur, erreur) {
  const message = document.createElement('div');
  message.className = 'message-erreur';
  message.setAttribute('role', 'alert'); // annoncé par les lecteurs d'écran
  message.textContent = erreur?.message ?? String(erreur); // texte brut, jamais de HTML
  conteneur.replaceChildren(message);
  console.error(erreur);
}
