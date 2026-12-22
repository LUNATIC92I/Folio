/**
 * CONFIGURATION DU PORTFOLIO
 * C'est le seul fichier à modifier pour vos informations personnelles.
 * Un champ laissé vide ("") n'est pas affiché : aucun lien cassé, aucune donnée inventée.
 */
window.HBH = window.HBH || {};

window.HBH.config = {
  // Coordonnées
  email: "",                                  // ex. "prenom.nom@domaine.com"
  linkedin: "",                               // URL complète du profil
  github: "https://github.com/lunatic92i",
  cv: "assets/cv/CV-Hissein-Banaye-Hassan.pdf",

  yearsOfExperience: 8,

  // Formulaire de contact. Tout service acceptant un POST JSON convient.
  //   Formspree : endpoint "https://formspree.io/f/VOTRE_ID"
  //   Web3Forms : endpoint "https://api.web3forms.com/submit", extra { access_key: "VOTRE_CLE" }
  form: {
    endpoint: "",
    extra: {}
  },

  // Dates libres, ex. { start: "Janvier 2022", end: "Aujourd'hui" }
  // details : lignes ajoutées au détail du poste, ex. ["Administration du parc informatique."]
  experience: {
    bad:    { start: "", end: "", details: [] },
    wfp:    { start: "", end: "", details: [] },
    adetic: { start: "", end: "", details: [] }
  },

  // status : "acquise" | "preparation" | "objectif"
  // date et url (lien de vérification) ne sont affichés que pour une certification acquise.
  certifications: {
    "security-plus": { status: "objectif", date: "", url: "" },
    "cysa-plus":     { status: "objectif", date: "", url: "" },
    "ceh":           { status: "objectif", date: "", url: "" },
    "sc-200":        { status: "objectif", date: "", url: "" },
    "cism":          { status: "objectif", date: "", url: "" },
    "cissp":         { status: "objectif", date: "", url: "" },
    "iso-27001":     { status: "objectif", date: "", url: "" }
  },

  // results : liste de phrases, ex. ["Trois sources de journaux intégrées."]
  projects: {
    "lunatic-siem":      { demo: "", repo: "", results: [] },
    "hunting-framework": { demo: "", repo: "", results: [] },
    "soc-automation":    { demo: "", repo: "", results: [] },
    "education":         { demo: "", repo: "", results: [] }
  }
};

// Active les styles qui dépendent de JavaScript avant le premier affichage.
document.documentElement.classList.add("js", "is-loading");
