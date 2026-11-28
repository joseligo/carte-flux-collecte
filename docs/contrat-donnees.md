# Contrat de données – `data/`

Ce document fixe le format des fichiers lus par la page web. Ces fichiers sont produits par `scripts/export_donnees.py` à partir de Supabase. Tout changement de format passe par une nouvelle `version`.

| Fichier | Contenu | Schéma source |
|---|---|---|
| `referentiel.json` | sites (dépôts, silo, port, teillage) et exploitations | `referentiel` |
| `parcelles.geojson` | fond de carte des parcelles | `parcellaire` |
| `apports.json` | bennes parcelle → dépôt | `logistique` |
| `mouvements.json` | camions dépôt → silo, dépôt/silo → port | `logistique` |

---

## 1. Conventions communes

| Règle | Format |
|---|---|
| Noms de champs | `snake_case` (convertis en camelCase par `donnees.js`) |
| Dates | Texte ISO `AAAA-MM-JJ`, sans heure |
| Horodatage de génération | Texte ISO `AAAA-MM-JJTHH:MM:SS` |
| Poids | Tonnes, nombre décimal, 2 décimales |
| Surfaces | Hectares, nombre décimal, 2 décimales |
| Coordonnées | WGS84 (EPSG:4326), ordre `[lon, lat]`, 6 décimales |
| Identifiants | Toujours du texte (`"D01"`, `"P0123"`) |
| Codes culture | Codes RPG (`code_cultu`) ; libellés et couleurs dans `config.js` |
| Valeur absente | `null`, jamais `""` ni `0` |

### Enveloppe

Chaque fichier `.json` est un objet de la forme :

```json
{
  "version": 1,
  "campagne": 2026,
  "genere_le": "2026-11-27T18:00:00",
  "<nom_du_tableau>": [ ... ]
}
```

Le GeoJSON reste standard (lisible par QGIS) : les mêmes métadonnées y sont placées dans un membre `"metadata"` à la racine.

Au chargement, `donnees.js` vérifie que les quatre fichiers ont la même `version` et la même `campagne`.

---

## 2. `referentiel.json`

```json
{
  "version": 1,
  "campagne": 2026,
  "genere_le": "2026-11-27T18:00:00",
  "sites": [
    { "code_site": "D01", "nom": "Dépôt de Boos", "type_site": "depot",
      "lon": 1.204100, "lat": 49.387200, "capacite": 4200.00 },
    { "code_site": "S01", "nom": "Silo de stockage", "type_site": "silo",
      "lon": 1.150000, "lat": 49.410000, "capacite": null },
    { "code_site": "PORT", "nom": "Port de Rouen", "type_site": "port",
      "lon": 1.060000, "lat": 49.450000, "capacite": null }
  ],
  "exploitations": [
    { "code_expl": "E07", "nom": "EARL des Trois Chênes", "code_site": "D02" }
  ]
}
```

### `sites`

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `code_site` | texte | oui, unique | Identifiant du site |
| `nom` | texte | oui | Libellé affiché |
| `type_site` | texte | oui | `depot`, `silo`, `port` ou `teillage` |
| `lon`, `lat` | nombre | oui | Centre du site (WGS84) |
| `capacite` | nombre (t) | non | Capacité de stockage ; `null` = pas d'alerte |

Source : `referentiel.depots`. Le silo, le port et le site de teillage y figurent comme des lignes, distinguées par `type_site`.

### `exploitations`

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `code_expl` | texte | oui, unique | Identifiant de l'exploitation |
| `nom` | texte | oui | Nom affiché dans l'info-bulle des parcelles |
| `code_site` | texte | oui | Dépôt de rattachement (colonne `depot`) |

Source : `referentiel.exploitation`.

---

## 3. `parcelles.geojson`

```json
{
  "type": "FeatureCollection",
  "metadata": { "version": 1, "campagne": 2026, "genere_le": "2026-11-27T18:00:00" },
  "features": [
    { "type": "Feature",
      "geometry": { "type": "Polygon", "coordinates": [[[1.200100, 49.385000], "..."]] },
      "properties": {
        "id_parcelle": "P0123",
        "code_expl": "E07",
        "code_cultu": "BTH",
        "surface_ha": 8.42,
        "date_debut_recolte": "2026-07-18",
        "date_fin_recolte": "2026-07-19"
      } }
  ]
}
```

| Propriété | Type | Obligatoire | Description |
|---|---|---|---|
| `id_parcelle` | texte | oui, unique | Identifiant de la parcelle |
| `code_expl` | texte | oui | Exploitation (lien vers `exploitations`) |
| `code_cultu` | texte | oui | Culture RPG de la campagne |
| `surface_ha` | nombre (ha) | oui | Surface |
| `date_debut_recolte` | date | non | Premier `date_apport` de la parcelle |
| `date_fin_recolte` | date | non | Dernier `date_apport` de la parcelle |

- Géométrie : `Polygon` ou `MultiPolygon`, simplifiée à environ 5 m (`ST_SimplifyPreserveTopology` en Lambert 93, puis `ST_Transform` en 4326).
- Les dates de récolte sont calculées par l'export à partir des apports. Elles valent `null` pour l'herbe et pour les parcelles sans apport.
- Le rendement et le tonnage ne sont pas stockés : la page les calcule (somme des `poids_net` de la parcelle ÷ `surface_ha`).

Source : `parcellaire.parcelles`.

---

## 4. `apports.json`

Une ligne par bon d'apport, c'est-à-dire une benne d'environ 28 t, de la parcelle au dépôt.

```json
{
  "version": 1,
  "campagne": 2026,
  "genere_le": "2026-11-27T18:00:00",
  "apports": [
    { "num_bon": "A000123", "date_apport": "2026-07-18",
      "id_parcelle": "P0123", "code_site": "D02",
      "code_cultu": "BTH", "poids_net": 27.84 }
  ]
}
```

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `num_bon` | texte | oui, unique | Numéro du bon d'apport |
| `date_apport` | date | oui | Date de livraison |
| `id_parcelle` | texte | oui | Parcelle d'origine (allumage et extinction sur la carte) |
| `code_site` | texte | oui | Dépôt de livraison |
| `code_cultu` | texte | oui | Culture livrée |
| `poids_net` | nombre (t) | oui | Poids net livré |

`code_site` et `code_cultu` sont portés par le bon, comme sur un vrai bon d'apport : la livraison peut se faire hors du dépôt de rattachement, et la culture livrée peut différer de la déclaration. L'exploitation se déduit de la parcelle.

Source : `logistique.apports`.

---

## 5. `mouvements.json`

Une ligne par camion d'environ 28 t, du dépôt vers le silo, ou du dépôt ou du silo vers le port.

```json
{
  "version": 1,
  "campagne": 2026,
  "genere_le": "2026-11-27T18:00:00",
  "mouvements": [
    { "num_bon": "M000045", "date_mouvement": "2026-07-22",
      "code_site_depart": "D02", "code_site_arrivee": "S01",
      "code_cultu": "BTH", "poids_net": 28.00 }
  ]
}
```

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `num_bon` | texte | oui, unique | Numéro du bon de transfert |
| `date_mouvement` | date | oui | Départ et arrivée le même jour |
| `code_site_depart` | texte | oui | Dépôt ou silo |
| `code_site_arrivee` | texte | oui | Silo ou port |
| `code_cultu` | texte | oui | Culture transportée |
| `poids_net` | nombre (t) | oui | Poids transporté |

Le type de flux se déduit du `type_site` d'arrivée : vers un `silo`, c'est un transfert (trait gris) ; vers un `port`, une vente (trait orange).

Le site `teillage` reçoit le lin (`LIF`) directement des parcelles, par des apports. Aucun mouvement n'en part pendant la campagne : le lin y est stocké, puis teillé au fil de l'année.

---

## 6. Règles de calcul

- **Stock** d'un site, pour une culture, à une date J = apports reçus + mouvements reçus − mouvements partis, cumulés jusqu'à J **inclus**. C'est l'état en fin de journée.
- **Pas d'heure** : dans une journée, la page répartit bennes et camions sur la durée du jour pour l'animation. L'ordre n'a pas d'effet sur les stocks.
- **Alerte de capacité** : calculée sur le stock total du site (toutes cultures), uniquement si `capacite` est renseignée.
- **Tri** des tableaux `apports` et `mouvements` : par date, puis par `num_bon`.

---

## 7. Contrôles à l'export (bloquants)

`export_donnees.py` refuse d'écrire `data/` si l'un de ces contrôles échoue :

1. **Références** : tous les `code_site`, `code_expl` et `id_parcelle` cités existent dans `referentiel.json` et `parcelles.geojson` ; tout `code_cultu` d'un apport ou d'un mouvement existe dans `referentiel.cultures_collecte` (les parcelles en herbe peuvent porter un code absent de cette table).
2. **Stocks positifs** : aucun stock ne devient négatif, quel que soit le site, la culture ou le jour.
3. **Fin de campagne** : les stocks des sites `depot` sont à 0 à la dernière date. Les sites `teillage` (et le silo) gardent leur stock.
4. **Dates** : toutes les dates sont comprises dans la campagne.

> Le contrôle 3 pourra passer en simple avertissement si l'option « stock tampon en dépôt » est mise en place.