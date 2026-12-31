import en from '../en/app';

export default {
  ...en,
  "nav": {
    "useBottomTabs": "Usa schede in basso",
    "useLeftNav": "Usa navigazione a sinistra",
    "openMenu": "Apri menu",
    "closeMenu": "Chiudi menu"
  },
  connection: { online: 'Online', offline: 'Non in linea' },
  datePicker: { selectDate: 'Seleziona data', done: 'Fine', year: 'Anno', month: 'Mese', day: 'Giorno', close: 'Chiudi', closeModal: 'Chiudi finestra' },
  tabs: { dashboard: 'Riepilogo', breakdown: 'Dettagli' },
  dashboard: { ...en.dashboard, totalCount: 'Conteggio totale', submitJapam: 'Invia il numero delle tue recitazioni' },
  breakdown: { title: 'Dettaglio giornaliero', summary: 'Riepilogo', totalDays: 'Giorni totali', totalChants: 'Recitazioni totali', dailyAverage: 'Media giornaliera', anonymous: 'Anonimo', all: 'Tutti' },
  submit: { ...en.submit, title: 'Invia oggi', hintAnonymous: 'Stai inviando in forma anonima. Registrati per associare il tuo nome.', dateLabel: 'Data (obbligatoria)', countLabel: 'Numero di recitazioni (obbligatorio)', countPlaceholder: 'Inserisci il numero', button: 'Invia il numero delle tue recitazioni', dateFuture: 'La data non può essere futura', required: 'Inserisci data e numero', submittingAs: 'Invio come', loggingInAs: 'Registrazione per {name}', anonymousUser: 'anonimo' },
  map: { noLocations: 'Nessun luogo ancora indicato', chants: 'recitazioni', locations: 'luoghi' },
  profile: { ...en.profile, open: 'Apri profilo', signedOutBody: 'Il riepilogo è disponibile senza un account. Accedi per collegare le tue recitazioni al tuo nome.' },
  status: { loading: 'Caricamento…', noSubmissions: 'Ancora nessun invio' },
  adminMap: { title: 'Luoghi di recitazione', hint: 'Vedi utenti e recitazioni su una mappa', users: 'Utenti', note: 'Gli utenti sono le persone che hanno effettuato l’accesso. Le recitazioni anonime sono conteggiate, ma non come utenti.', zoomIn: 'Ingrandisci', zoomOut: 'Riduci' },
  errors: { loadFailed: 'Impossibile caricare i dati', retry: 'Riprova' },
};
