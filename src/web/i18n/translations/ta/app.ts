import en from '../en/app';

export default {
  ...en,
  connection: { online: 'இணைப்பில்', offline: 'இணைப்பு இல்லை' },
  datePicker: { selectDate: 'தேதியைத் தேர்ந்தெடுக்கவும்', done: 'முடிந்தது', year: 'ஆண்டு', month: 'மாதம்', day: 'நாள்', close: 'மூடு', closeModal: 'சாளரத்தை மூடு' },
  tabs: { dashboard: 'முகப்புப் பக்கம்', breakdown: 'விவரங்கள்' },
  dashboard: { ...en.dashboard, totalCount: 'மொத்த எண்ணிக்கை', submitJapam: 'உங்கள் ஜப எண்ணிக்கையைச் சமர்ப்பிக்கவும்' },
  breakdown: { title: 'தினசரி விவரங்கள்', summary: 'சுருக்கம்', totalDays: 'மொத்த நாட்கள்', totalChants: 'மொத்த ஜபங்கள்', dailyAverage: 'தினசரி சராசரி', anonymous: 'அநாமதேய', all: 'அனைத்தும்' },
  submit: { ...en.submit, title: 'இன்று சமர்ப்பிக்கவும்', hintAnonymous: 'நீங்கள் பெயரின்றிச் சமர்ப்பிக்கிறீர்கள். உங்கள் பெயரைப் பதிவு செய்யப் பதிவுசெய்க.', dateLabel: 'தேதி (அவசியம்)', countLabel: 'ஜப எண்ணிக்கை (அவசியம்)', countPlaceholder: 'எண்ணிக்கையை உள்ளிடவும்', button: 'உங்கள் ஜப எண்ணிக்கையைச் சமர்ப்பிக்கவும்', dateFuture: 'தேதி எதிர்காலத்தில் இருக்க முடியாது', required: 'தேதி மற்றும் எண்ணிக்கையை உள்ளிடவும்', submittingAs: 'சமர்ப்பிப்பவர்', loggingInAs: '{name} சார்பாகப் பதிவு செய்கிறீர்கள்', anonymousUser: 'பெயரில்லாதவர்' },
  map: { noLocations: 'இன்னும் இடங்கள் பதிவு செய்யப்படவில்லை', chants: 'ஜபங்கள்', locations: 'இடங்கள்' },
  profile: { ...en.profile, open: 'சுயவிவரத்தைத் திற', signedOutBody: 'கணக்கு இல்லாமலும் முகப்புப் பக்கத்தைப் பார்க்கலாம். உங்கள் ஜப எண்ணிக்கையை உங்கள் பெயருடன் இணைக்க உள்நுழையவும்.' },
  status: { loading: 'ஏற்றுகிறது…', noSubmissions: 'இன்னும் சமர்ப்பிப்புகள் இல்லை' },
  adminMap: { title: 'ஜப இடங்கள்', hint: 'வரைபடத்தில் பயனர்கள் மற்றும் ஜப எண்ணிக்கையைப் பார்க்கவும்', users: 'பயனர்கள்', note: 'உள்நுழைந்தவர்களே பயனர்கள். பெயரில்லா ஜபங்கள் எண்ணப்படும், ஆனால் பயனர்களாக அல்ல.', zoomIn: 'பெரிதாக்கு', zoomOut: 'சிறிதாக்கு' },
  errors: { loadFailed: 'தகவல்களை ஏற்ற முடியவில்லை', retry: 'மீண்டும் முயற்சிக்கவும்' },
};
