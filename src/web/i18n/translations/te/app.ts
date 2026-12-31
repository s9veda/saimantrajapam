import en from '../en/app';

export default {
  ...en,
  "nav": {
    "useBottomTabs": "కింద ట్యాబ్‌లు వాడండి",
    "useLeftNav": "ఎడమ నావిగేషన్ వాడండి",
    "openMenu": "మెనూ తెరవండి",
    "closeMenu": "మెనూ మూసివేయండి"
  },
  connection: { online: 'ఆన్‌లైన్', offline: 'ఆఫ్‌లైన్' },
  datePicker: { selectDate: 'తేదీని ఎంచుకోండి', done: 'పూర్తయింది', year: 'సంవత్సరం', month: 'నెల', day: 'రోజు', close: 'మూసివేయండి', closeModal: 'విండోను మూసివేయండి' },
  tabs: { dashboard: 'ముఖ్య పేజీ', breakdown: 'వివరాలు' },
  dashboard: { ...en.dashboard, totalCount: 'మొత్తం సంఖ్య', submitJapam: 'మీ జప సంఖ్యను పంపండి' },
  breakdown: { title: 'రోజువారీ వివరాలు', summary: 'సారాంశం', totalDays: 'మొత్తం రోజులు', totalChants: 'మొత్తం జపాలు', dailyAverage: 'రోజువారీ సగటు', anonymous: 'అనామక', all: 'అందరివి' },
  submit: { ...en.submit, title: 'ఈ రోజు పంపండి', hintAnonymous: 'మీరు అనామకంగా పంపుతున్నారు. మీ పేరును నమోదు చేయడానికి నమోదు చేసుకోండి.', dateLabel: 'తేదీ (అవసరం)', countLabel: 'జప సంఖ్య (అవసరం)', countPlaceholder: 'సంఖ్యను నమోదు చేయండి', button: 'మీ జప సంఖ్యను పంపండి', dateFuture: 'తేదీ భవిష్యత్తులో ఉండకూడదు', required: 'తేదీ మరియు సంఖ్యను నమోదు చేయండి', submittingAs: 'పంపుతున్నవారు', loggingInAs: '{name} కోసం నమోదు చేస్తున్నారు', anonymousUser: 'అనామకులు' },
  map: { noLocations: 'ఇంకా ప్రాంతాలు నమోదు కాలేదు', chants: 'జపాలు', locations: 'ప్రాంతాలు' },
  profile: { ...en.profile, open: 'ప్రొఫైల్ తెరవండి', signedOutBody: 'ఖాతా లేకుండానే ముఖ్య పేజీ అందుబాటులో ఉంటుంది. మీ జప సంఖ్యను మీ పేరుతో అనుసంధానించడానికి సైన్ ఇన్ చేయండి.' },
  status: { loading: 'లోడ్ అవుతోంది…', noSubmissions: 'ఇంకా సమర్పణలు లేవు' },
  adminMap: { title: 'జప ప్రదేశాలు', hint: 'మ్యాప్‌లో వినియోగదారులు మరియు జప సంఖ్యలను చూడండి', users: 'వినియోగదారులు', note: 'సైన్ ఇన్ చేసినవారే వినియోగదారులు. అనామక జపాలు లెక్కించబడతాయి, కానీ వినియోగదారులుగా కాదు.', zoomIn: 'జూమ్ ఇన్', zoomOut: 'జూమ్ అవుట్' },
  errors: { loadFailed: 'సమాచారాన్ని లోడ్ చేయలేకపోయాము', retry: 'మళ్లీ ప్రయత్నించండి' },
};
