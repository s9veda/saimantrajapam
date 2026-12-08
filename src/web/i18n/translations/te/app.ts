import en from '../en/app';

export default {
  ...en,
  datePicker: { selectDate: 'తేదీని ఎంచుకోండి', done: 'పూర్తయింది', year: 'సంవత్సరం', month: 'నెల', day: 'రోజు', close: 'మూసివేయండి', closeModal: 'విండోను మూసివేయండి' },
  tabs: { dashboard: 'ముఖ్య పేజీ', breakdown: 'వివరాలు', map: 'పటం' },
  dashboard: { ...en.dashboard, totalCount: 'మొత్తం సంఖ్య', submitJapam: 'మీ జప సంఖ్యను పంపండి' },
  breakdown: { title: 'రోజువారీ వివరాలు', summary: 'సారాంశం', totalDays: 'మొత్తం రోజులు', totalChants: 'మొత్తం జపాలు', dailyAverage: 'రోజువారీ సగటు', anonymous: 'అనామక', all: 'అందరివి' },
  submit: { ...en.submit, title: 'ఈ రోజు పంపండి', hintAnonymous: 'మీరు అనామకంగా పంపుతున్నారు. మీ పేరును నమోదు చేయడానికి నమోదు చేసుకోండి.', dateLabel: 'తేదీ (అవసరం)', countLabel: 'జప సంఖ్య (అవసరం)', countPlaceholder: 'సంఖ్యను నమోదు చేయండి', button: 'మీ జప సంఖ్యను పంపండి', dateFuture: 'తేదీ భవిష్యత్తులో ఉండకూడదు', required: 'తేదీ మరియు సంఖ్యను నమోదు చేయండి', submittingAs: 'పంపుతున్నవారు', loggingInAs: '{name} కోసం నమోదు చేస్తున్నారు', anonymousUser: 'అనామకులు' },
  map: { title: 'పాల్గొన్న ప్రాంతాలు', locationSummary: 'ప్రాంతాల సారాంశం', noLocations: 'ఇంకా ప్రాంతాలు నమోదు కాలేదు', chants: 'జపాలు', locations: 'ప్రాంతాలు' },
  profile: { ...en.profile, open: 'ప్రొఫైల్ తెరవండి', signedOutBody: 'ఖాతా లేకుండానే ముఖ్య పేజీ అందుబాటులో ఉంటుంది. మీ జప సంఖ్యను మీ పేరుతో అనుసంధానించడానికి సైన్ ఇన్ చేయండి.' },
  errors: { loadFailed: 'సమాచారాన్ని లోడ్ చేయలేకపోయాము', retry: 'మళ్లీ ప్రయత్నించండి' },
};
