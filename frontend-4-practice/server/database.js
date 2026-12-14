// "База данных" имитационного сервера


export const TODAY = {
  day: 3,
  month: 5, // 0-индексный: 5 = июнь
  year: 2025,
};

// Даты, на которые запись закрыта 
export const BLOCKED_DATES = ['2025-06-07', '2025-06-08'];

// Набор слотов для будней
export const SLOTS_WEEKDAYS = [
  { time: '10:00', available: true },
  { time: '11:00', available: false },
  { time: '12:00', available: true },
  { time: '13:00', available: false },
  { time: '14:00', available: true },
  { time: '15:00', available: true },
  { time: '16:00', available: true },
  { time: '17:00', available: true },
];

// Набор слотов для выходных
export const SLOTS_WEEKEND = [
  { time: '10:00', available: false },
  { time: '11:00', available: true },
  { time: '12:00', available: true },
  { time: '13:00', available: true },
  { time: '14:00', available: false },
  { time: '15:00', available: true },
  { time: '16:00', available: true },
  { time: '17:00', available: false },
];