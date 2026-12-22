# Portfolio de Hissein Banaye Hassan

Site vitrine en HTML5, CSS3 et JavaScript natif, sans étape de compilation. Les polices et les bibliothèques (GSAP, ScrollTrigger, Three.js) sont hébergées dans le dépôt : aucun appel à un CDN.

## Voir le site

Ouvrez `index.html`, ou lancez un serveur local :

```bash
python3 -m http.server 8000
```

## À compléter avant la mise en ligne

Tout se règle dans **`js/config.js`**. Un champ vide n'est pas affiché.

| Champ | Effet |
|---|---|
| `email`, `linkedin`, `github` | Liens de la section Contact et du pied de page |
| `cv` | Fichier du bouton « Télécharger le CV ». Le PDF fourni a été généré à partir du contenu du site : remplacez-le par votre CV |
| `yearsOfExperience` | Fiche et compteur |
| `form.endpoint` | Service d'envoi du formulaire |
| `experience` | Dates de chaque poste, et lignes de détail (`details`) |
| `certifications` | Statut réel : `acquise`, `preparation` ou `objectif` (valeur par défaut partout) |
| `projects` | Liens de démonstration, dépôts GitHub et résultats |

Les textes (missions, descriptions, technologies des projets) se modifient dans `index.html`. Ceux des fiches Expertise et Technologies sont dans `js/details.js`.

### Formulaire de contact

Tout service acceptant un POST JSON convient :

```js
form: { endpoint: "https://formspree.io/f/VOTRE_ID", extra: {} }
// ou
form: { endpoint: "https://api.web3forms.com/submit", extra: { access_key: "VOTRE_CLE" } }
```

Sans `endpoint`, le formulaire indique que le message n'est pas parti, puis propose d'ouvrir la messagerie (si `email` est renseigné) ou de copier le texte. Le succès n'est affiché qu'après une réponse positive du service.

### Partage sur les réseaux

Une fois le domaine connu, remplacez `og:image` dans `index.html` par une URL absolue, puis ajoutez :

```html
<link rel="canonical" href="https://votre-domaine/">
<meta property="og:url" content="https://votre-domaine/">
```

## Structure

```
index.html            Contenu, SEO et données structurées
css/style.css         Fondations et composants
css/animations.css    Animations CSS et mouvement réduit
css/responsive.css    Du téléphone à la 4K
js/config.js          Informations personnelles
js/details.js         Textes des fiches Expertise et Technologies
js/main.js            Navigation, filtres, fiches, formulaire, chargement
js/interactions.js    Curseur, relief 3D, boutons magnétiques, retours tactiles
js/animations.js      Introduction et animations au défilement
js/particles.js       Fond animé, onde de télémétrie, suivi de la cadence
js/effects.js         Pluie numérique et flux de données
js/globe.js           Globe 3D (globe-data.js : relief des continents)
js/dashboard.js       Cybersecurity Lab
js/vendor/            Bibliothèques et licences
assets/               Images, icônes, polices, CV
```

## Choix techniques

- **Performance** : les canvas ne tournent que s'ils sont visibles ; particules et résolution réduites sur mobile, puis abaissées automatiquement si la cadence passe sous 24 images par seconde.
- **Accessibilité** : navigation au clavier, focus visible, `prefers-reduced-motion` respecté, contenu lisible sans WebGL.
- **Sécurité** : Content Security Policy dans la page, sans script en ligne. À l'hébergement, ajoutez les en-têtes `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff` et `Strict-Transport-Security`.
- **Cybersecurity Lab** : données fictives, adresses IP réservées à la documentation (RFC 5737).
