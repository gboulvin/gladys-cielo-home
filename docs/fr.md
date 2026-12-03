# Cielo Home

Climatiseurs Cielo Home (Breez) : mode, consigne, ventilation et température, via le cloud Cielo.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Cielo Home** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Générez une clé d'API dans le [portail web Cielo](https://home.cielowigle.com) : ouvrez le menu, puis la section **Home Assistant**, et copiez la clé (une clé ne sert qu'une fois ; en obtenir une nouvelle impose de révoquer l'ancienne). Collez-la dans le champ **Clé d'API** de l'intégration, puis enregistrez. **Intervalle de rafraîchissement** règle la fréquence de lecture du cloud (60 s minimum, 120 s par défaut). Le bouton **Tester la connexion** vérifie la clé.

## Utilisation

Lancez une recherche : chaque appareil Cielo (Breez Max, Breez Edge Pro, thermostats) apparaît avec marche/arrêt, mode, température cible, ventilation, température et humidité. Les changements faits dans l'application Cielo ou à la télécommande sont repris au rafraîchissement suivant. L'intégration n'utilise que le cloud Cielo.

## Scènes et tableaux de bord

**Déclencheurs :** _Mode modifié_ et _Appareil hors ligne_, avec un filtre par appareil.

**Actions :** _Piloter un climatiseur_ (marche/arrêt, mode, consigne, ventilation : les champs vides ne changent pas) et _Rafraîchir les climatiseurs_.

**Widget :** _Climatiseurs_ affiche température, consigne et mode de chaque unité, avec un bouton marche/arrêt.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-cielo-home/issues).
