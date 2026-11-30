/**
 * source-json.js – Source de données « json » : lit les 4 fichiers du contrat.
 *
 * Rôle volontairement limité : LIRE les fichiers et les renvoyer tels quels
 * (snake_case, enveloppe comprise). Aucune vérification ni conversion ici :
 * c'est donnees.js qui contrôle la version et la campagne, convertit en
 * camelCase et construit les index (cf. docs/contrat-donnees.md).
 *
 * Interface commune à toutes les sources (json, puis demo, supabase…) :
 *   lire(dossier) → Promise<{ referentiel, parcelles, apports, mouvements }>
 *
 * Chargé comme module ES : import { lire } from './sources/source-json.js';
 */

// ---------------------------------------------------------------------------
// 1. Fichiers attendus
// ---------------------------------------------------------------------------

/** Nom de chaque fichier, indexé par la clé de l'objet renvoyé par lire(). */
const FICHIERS = Object.freeze({
  referentiel: 'referentiel.json',
  parcelles:   'parcelles.geojson',
  apports:     'apports.json',
  mouvements:  'mouvements.json',
});

// ---------------------------------------------------------------------------
// 2. Point d'entrée de la source
// ---------------------------------------------------------------------------

/**
 * Lit les 4 fichiers du dossier, en parallèle.
 *
 * @param {string} dossier  Dossier relatif à index.html (ex. 'data/').
 * @returns {Promise<{referentiel: object, parcelles: object,
 *                    apports: object, mouvements: object}>}
 *          Contenus bruts, tels qu'écrits par l'export.
 */
export async function lire(dossier) {
  const prefixe = dossier.endsWith('/') ? dossier : `${dossier}/`;
  const cles = Object.keys(FICHIERS);

  const contenus = await Promise.all(
    cles.map((cle) => lireFichier(prefixe + FICHIERS[cle]))
  );

  // Reconstitue { referentiel: …, parcelles: …, … } dans l'ordre des clés.
  return Object.fromEntries(cles.map((cle, i) => [cle, contenus[i]]));
}

// ---------------------------------------------------------------------------
// 3. Lecture d'un fichier
// ---------------------------------------------------------------------------

/**
 * Télécharge un fichier et le décode en JSON.
 * Les trois pannes possibles donnent chacune un message distinct.
 *
 * @param {string} chemin  Chemin relatif à index.html.
 * @returns {Promise<object>}
 * @throws {Error} Message en français, prêt à être affiché, si un fichier
 *                 est injoignable, absent ou n'est pas du JSON valide.
 *                 Le premier fichier en échec interrompt le chargement.
 */
async function lireFichier(chemin) {
  let reponse;

  // a) Aucune réponse : serveur local arrêté, réseau coupé…
  //    (fetch ne lève une erreur que dans ce cas, pas sur un 404).
  try {
    // 'no-cache' : le navigateur revérifie le fichier à chaque chargement,
    // pour voir tout de suite des données régénérées par l'export.
    reponse = await fetch(chemin, { cache: 'no-cache' });
  } catch (cause) {
    throw new Error(
      `Impossible de lire ${chemin} : le serveur local est-il lancé ` +
      `(python -m http.server 8000) ?`,
      { cause }
    );
  }

  // b) Réponse en erreur : fichier absent (404) ou autre statut HTTP.
  if (!reponse.ok) {
    const detail = reponse.status === 404
      ? 'fichier introuvable'
      : `erreur HTTP ${reponse.status}`;
    throw new Error(`Chargement des données impossible : ${chemin} (${detail}).`);
  }

  // c) Fichier présent mais illisible (JSON tronqué ou mal formé).
  try {
    return await reponse.json();
  } catch (cause) {
    throw new Error(`Fichier mal formé (JSON invalide) : ${chemin}.`, { cause });
  }
}
