import {
  TODAY,
  BLOCKED_DATES,
  SLOTS_WEEKDAYS,
  SLOTS_WEEKEND,
} from './database.js';


const DELAY_MS = 700;

function formatDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function mockApiPlugin() {
  return {
    name: 'mock-api-server',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }

        const url = new URL(req.url, 'http://localhost');

        const sendJson = (statusCode, payload) => {
          setTimeout(() => {
            res.statusCode = statusCode;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify(payload));
          }, DELAY_MS);
        };

        // GET /api/booking/today
        if (url.pathname === '/api/booking/today' && req.method === 'GET') {
          return sendJson(200, TODAY);
        }

        // GET /api/slots?day=&month=&year=
        if (url.pathname === '/api/slots' && req.method === 'GET') {
          const day = Number(url.searchParams.get('day'));
          const monthRaw = url.searchParams.get('month');
          const month = Number(monthRaw);
          const year = Number(url.searchParams.get('year'));

          if (
            !day ||
            monthRaw === null ||
            Number.isNaN(month) ||
            month < 0 ||
            month > 11 ||
            !year
          ) {
            return sendJson(400, { error: 'Некорректные параметры даты' });
          }

          // Имитация ошибки сервера для проверки сценария ошибки:
        
          if (day === 16 && month === 5 && year === 2025) {
            return sendJson(500, {
              error: 'Ошибка сервера: не удалось загрузить слоты',
            });
          }

          const dateKey = formatDateKey(year, month, day);

          if (BLOCKED_DATES.includes(dateKey)) {
            return sendJson(400, { error: 'На эту дату запись недоступна' });
          }

          const requestedDate = new Date(year, month, day);
          const todayDate = new Date(TODAY.year, TODAY.month, TODAY.day);

          if (requestedDate < todayDate) {
            return sendJson(400, { error: 'Нельзя выбрать прошедшую дату' });
          }

          const dayOfWeek = requestedDate.getDay(); // 0 = вс, 6 = сб
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
          const sourceSlots = isWeekend ? SLOTS_WEEKEND : SLOTS_WEEKDAYS;

          return sendJson(200, {
            date: dateKey,
            slots: sourceSlots.map((s) => ({ ...s })),
          });
        }

        return sendJson(404, { error: 'Эндпоинт не найден' });
      });
    },
  };
}