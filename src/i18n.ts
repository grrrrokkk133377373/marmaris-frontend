import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  uz: {
    translation: {
      login: 'Kirish', phone: 'Telefon', password: 'Parol', logout: 'Chiqish',
      dashboard: 'Bosh sahifa', chessboard: 'Shaxmatka', bookings: 'Bronlar',
      guests: 'Mehmonlar', rooms: 'Xonalar', cash: 'Kassa', reports: 'Hisobotlar',
      staff: 'Xodimlar', cleaning: 'Tozalash', branches: 'Filiallar',
      arrivalsToday: 'Bugun keladi', departuresToday: 'Bugun chiqadi',
      todayIncome: 'Bugungi tushum', pendingCleaning: 'Tozalash kutilmoqda',
      available: "Bo'sh", occupied: 'Band', dirty: 'Iflos', maintenance: 'Remontda',
      newBooking: 'Yangi bron', checkIn: 'Check-in', checkOut: 'Check-out',
      cancel: 'Bekor qilish', save: 'Saqlash', close: 'Yopish',
      guest: 'Mehmon', room: 'Xona', total: 'Jami', paid: "To'langan", debt: 'Qarz',
      status: 'Holat', channel: 'Kanal', openShift: 'Smena ochish', closeShift: 'Smena yopish',
      payment: "To'lov", expense: 'Xarajat', amount: 'Summa', excel: 'Excel yuklab olish',
      period_day: 'Kun', period_week: 'Hafta', period_month: 'Oy', period_year: 'Yil',
      revenue: 'Tushum', channels: 'Kanallar', debtors: 'Qarzdorlar', occupancy: 'Bandlik',
    },
  },
  ru: {
    translation: {
      login: 'Войти', phone: 'Телефон', password: 'Пароль', logout: 'Выйти',
      dashboard: 'Главная', chessboard: 'Шахматка', bookings: 'Брони',
      guests: 'Гости', rooms: 'Номера', cash: 'Касса', reports: 'Отчёты',
      staff: 'Сотрудники', cleaning: 'Уборка', branches: 'Филиалы',
      arrivalsToday: 'Заезд сегодня', departuresToday: 'Выезд сегодня',
      todayIncome: 'Выручка за день', pendingCleaning: 'Ожидает уборки',
      available: 'Свободен', occupied: 'Занят', dirty: 'Грязный', maintenance: 'Ремонт',
      newBooking: 'Новая бронь', checkIn: 'Заезд', checkOut: 'Выезд',
      cancel: 'Отменить', save: 'Сохранить', close: 'Закрыть',
      guest: 'Гость', room: 'Номер', total: 'Итого', paid: 'Оплачено', debt: 'Долг',
      status: 'Статус', channel: 'Канал', openShift: 'Открыть смену', closeShift: 'Закрыть смену',
      payment: 'Оплата', expense: 'Расход', amount: 'Сумма', excel: 'Скачать Excel',
      period_day: 'День', period_week: 'Неделя', period_month: 'Месяц', period_year: 'Год',
      revenue: 'Выручка', channels: 'Каналы', debtors: 'Должники', occupancy: 'Загрузка',
    },
  },
  en: {
    translation: {
      login: 'Sign in', phone: 'Phone', password: 'Password', logout: 'Log out',
      dashboard: 'Dashboard', chessboard: 'Room grid', bookings: 'Bookings',
      guests: 'Guests', rooms: 'Rooms', cash: 'Cash desk', reports: 'Reports',
      staff: 'Staff', cleaning: 'Cleaning', branches: 'Branches',
      arrivalsToday: 'Arriving today', departuresToday: 'Departing today',
      todayIncome: "Today's income", pendingCleaning: 'Pending cleaning',
      available: 'Available', occupied: 'Occupied', dirty: 'Dirty', maintenance: 'Maintenance',
      newBooking: 'New booking', checkIn: 'Check-in', checkOut: 'Check-out',
      cancel: 'Cancel', save: 'Save', close: 'Close',
      guest: 'Guest', room: 'Room', total: 'Total', paid: 'Paid', debt: 'Debt',
      status: 'Status', channel: 'Channel', openShift: 'Open shift', closeShift: 'Close shift',
      payment: 'Payment', expense: 'Expense', amount: 'Amount', excel: 'Download Excel',
      period_day: 'Day', period_week: 'Week', period_month: 'Month', period_year: 'Year',
      revenue: 'Revenue', channels: 'Channels', debtors: 'Debtors', occupancy: 'Occupancy',
    },
  },
};

i18n.use(initReactI18next).init({
  resources,
  lng: localStorage.getItem('lang') ?? 'uz',
  fallbackLng: 'uz',
  interpolation: { escapeValue: false },
});

export default i18n;
