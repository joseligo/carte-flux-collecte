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
