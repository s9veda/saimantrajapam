import en from '../en/app';

export default {
  ...en,
  "nav": {
    "useBottomTabs": "Вкладки снизу",
    "useLeftNav": "Навигация слева",
    "openMenu": "Открыть меню",
    "closeMenu": "Закрыть меню"
  },
  connection: { online: 'В сети', offline: 'Не в сети' },
  datePicker: { selectDate: 'Выбрать дату', done: 'Готово', year: 'Год', month: 'Месяц', day: 'День', close: 'Закрыть', closeModal: 'Закрыть окно' },
  tabs: { dashboard: 'Главная', breakdown: 'Подробности' },
  dashboard: { ...en.dashboard, totalCount: 'Общее количество', submitJapam: 'Отправить количество повторений' },
  breakdown: { title: 'По дням', summary: 'Итого', totalDays: 'Всего дней', totalChants: 'Всего повторений', dailyAverage: 'Среднее за день', anonymous: 'Аноним', all: 'Все' },
  submit: { ...en.submit, title: 'Отправить за сегодня', hintAnonymous: 'Вы отправляете анонимно. Зарегистрируйтесь, чтобы указать своё имя.', dateLabel: 'Дата (обязательно)', countLabel: 'Количество повторений (обязательно)', countPlaceholder: 'Введите количество', button: 'Отправить количество повторений', dateFuture: 'Дата не может быть в будущем', required: 'Укажите дату и количество', submittingAs: 'Отправитель:', loggingInAs: 'Запись для {name}', anonymousUser: 'аноним' },
  map: { noLocations: 'Места пока не указаны', chants: 'повторений', locations: 'мест' },
  profile: { ...en.profile, open: 'Открыть профиль', signedOutBody: 'Главная страница доступна без учётной записи. Войдите, чтобы связать количество повторений с вашим именем.' },
  status: { loading: 'Загрузка…', noSubmissions: 'Пока нет записей' },
  adminMap: { title: 'Места повторения', hint: 'Пользователи и повторения на карте', users: 'Пользователи', note: 'Пользователи — это вошедшие в аккаунт люди. Анонимные повторения учитываются, но не как пользователи.', zoomIn: 'Увеличить', zoomOut: 'Уменьшить' },
  errors: { loadFailed: 'Не удалось загрузить данные', retry: 'Повторить' },
};
