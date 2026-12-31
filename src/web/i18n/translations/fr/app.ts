import en from '../en/app';

export default {
  ...en,
  "nav": {
    "useBottomTabs": "Onglets en bas",
    "useLeftNav": "Navigation à gauche",
    "openMenu": "Ouvrir le menu",
    "closeMenu": "Fermer le menu"
  },
  datePicker: { selectDate: 'Choisir une date', done: 'Terminé', year: 'Année', month: 'Mois', day: 'Jour', close: 'Fermer', closeModal: 'Fermer la fenêtre' },
  connection: { online: 'En ligne', offline: 'Hors ligne' },
  app: { title: 'Sai Mantra Japam' },
  tabs: { dashboard: 'Tableau de bord', breakdown: 'Détail' },
  dashboard: { ...en.dashboard, totalCount: 'Total', submitJapam: 'Soumettre votre nombre de récitations' },
  breakdown: { title: 'Détail quotidien', summary: 'Résumé', totalDays: 'Nombre de jours', totalChants: 'Total des récitations', dailyAverage: 'Moyenne quotidienne', anonymous: 'Anonyme', all: 'Tous' },
  submit: { ...en.submit, title: 'Soumettre aujourd’hui', hintAnonymous: 'Votre contribution est anonyme. Inscrivez-vous pour associer votre nom.', dateLabel: 'Date (obligatoire)', countLabel: 'Nombre de récitations (obligatoire)', countPlaceholder: 'Saisir le nombre', button: 'Soumettre votre nombre de récitations', dateFuture: 'La date ne peut pas être dans le futur', required: 'Indiquez la date et le nombre', submittingAs: 'Contribution de', loggingInAs: 'Enregistrement pour {name}', anonymousUser: 'anonyme' },
  map: { noLocations: 'Aucun lieu indiqué pour le moment', chants: 'récitations', locations: 'lieux' },
  profile: { ...en.profile, open: 'Ouvrir le profil', signedOutBody: 'Le tableau de bord est accessible sans compte. Connectez-vous pour associer vos récitations à votre nom.' },
  status: { loading: 'Chargement…', noSubmissions: 'Aucune contribution pour le moment' },
  adminMap: { title: 'Lieux de récitation', hint: 'Voir les utilisateurs et les récitations sur une carte', users: 'Utilisateurs', note: 'Les utilisateurs sont les personnes connectées. Les récitations anonymes sont comptées, mais pas comme utilisateurs.', zoomIn: 'Zoom avant', zoomOut: 'Zoom arrière' },
  errors: { loadFailed: 'Impossible de charger les données', retry: 'Réessayer' },
};
