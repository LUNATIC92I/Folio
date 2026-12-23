/**
 * CONFIGURATION DU PORTFOLIO
 * C'est le seul fichier à modifier pour vos informations personnelles.
 * Un champ laissé vide ("") n'est pas affiché : aucun lien cassé, aucune donnée inventée.
 */
window.HBH = window.HBH || {};

window.HBH.config = {
  // Coordonnées
  email: "",                                  // visible publiquement une fois renseigné, ex. "prenom.nom@domaine.com"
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

  // Dates libres, ex. { start: "Janvier 2022", end: "mars 2024" }
  // details : lignes ajoutées au détail du poste, ex. ["Administration du parc informatique."]
  experience: {
    bad:     { start: "Depuis janvier 2025", end: "", details: [] },
    wfp:     { start: "Août 2022", end: "décembre 2025", details: [] },
    ecobank: { start: "Juin 2020", end: "juillet 2022", details: [] },
    adetic:  { start: "Septembre 2019", end: "juin 2020", details: [] }
  },

  // status : "acquise" | "preparation" | "objectif"
  // date et url (lien de vérification) ne sont affichés que pour une certification acquise.
  certifications: {
    "cissp":     { status: "acquise", date: "", url: "" },
    "cism":      { status: "acquise", date: "", url: "" },
    "cllmsp":    { status: "acquise", date: "2026", url: "" },
    "csocf":     { status: "acquise", date: "2026", url: "" },
    "ccep":      { status: "acquise", date: "2025", url: "" },
    "cip":       { status: "acquise", date: "2025", url: "" },
    "sc-200":    { status: "acquise", date: "2023", url: "" },
    "cysa-plus": { status: "acquise", date: "2022", url: "" },
    "ceh":       { status: "acquise", date: "2022", url: "" },
    "cnss":      { status: "acquise", date: "2019", url: "" }
  },

  // results : si la liste est remplie, elle remplace les résultats affichés dans la fiche.
  projects: {
    "regional-soc":      { demo: "", repo: "", results: [] },
    "hunting-framework": { demo: "", repo: "", results: [] },
    "soc-automation":    { demo: "", repo: "", results: [] },
    "ueba":              { demo: "", repo: "", results: [] },
    "red-blue":          { demo: "", repo: "", results: [] },
    "iso-27001":         { demo: "", repo: "", results: [] },
    "lunatic-siem":      { demo: "", repo: "", results: [] },
    "education":         { demo: "", repo: "", results: [] }
  }
};

// Active les styles qui dépendent de JavaScript avant le premier affichage.
document.documentElement.classList.add("js", "is-loading");
