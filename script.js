// ==================== 1. ДАННЫЕ ====================

const MONTHS_NOMINATIVE = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

const MONTHS_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
];

// getDay(): 0 — воскресенье, 1 — понедельник, ..., 6 — суббота
const DAYS_OF_WEEK = [
  'воскресенье', 'понедельник', 'вторник', 'среда',
  'четверг', 'пятница', 'суббота'
];

const BASE_SLOTS = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

// "Сегодня" зафиксировано на 2 июня 2025 года, чтобы календарь и макет совпадали:
// дни 26–31 мая и 1 июня будут недоступны как прошедшие.
// Если нужно проверять по реальной текущей дате, замените на:
// const TODAY = new Date();
const TODAY = new Date(2025, 5, 2);

// Дополнительные недоступные дни (как 7 и 8 июня в макете)
const BLOCKED_DATES = ['2025-06-07', '2025-06-08'];

// ==================== 2. СОСТОЯНИЕ ====================

const state = {
  currentYear: 2025,
  currentMonth: 5, // 0-индексный: 5 = Июнь
  selectedDate: new Date(2025, 5, 3), // 3 июня 2025
  selectedTime: '12:00',
  slots: []
};

// Ссылки на DOM-элементы (заполняются в init)
let calendarTitleEl;
let calendarDaysEl;
let timeSlotsEl;
let summaryDateEl;
let summaryTimeEl;
let prevMonthBtn;
let nextMonthBtn;
let confirmBtn;

// ==================== 3. ЧИСТЫЕ ФУНКЦИИ ====================

function compareDates(date1, date2) {
  const d1 = new Date(date1.getFullYear(), date1.getMonth(), date1.getDate());
  const d2 = new Date(date2.getFullYear(), date2.getMonth(), date2.getDate());
  return d1.getTime() - d2.getTime();
}

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isDateSelectable(day, month, year, today) {
  const date = new Date(year, month, day);

  // Нельзя выбирать дни раньше "сегодня"
  if (compareDates(date, today) < 0) {
    return false;
  }

  // Проверка списка заблокированных дат
  if (BLOCKED_DATES.includes(formatDateKey(date))) {
    return false;
  }

  return true;
}

function buildCalendarGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  // Сдвиг для недели, начинающейся с понедельника
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells = [];

  // Дни предыдущего месяца
  for (let i = startOffset - 1; i >= 0; i--) {
    cells.push({
      day: daysInPrevMonth - i,
      month: month === 0 ? 11 : month - 1,
      year: month === 0 ? year - 1 : year,
      isCurrentMonth: false
    });
  }

  // Дни текущего месяца
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      day: d,
      month,
      year,
      isCurrentMonth: true
    });
  }

  // Дни следующего месяца до полной недели
  const totalCells = Math.ceil(cells.length / 7) * 7;
  let nextDay = 1;
  while (cells.length < totalCells) {
    cells.push({
      day: nextDay++,
      month: month === 11 ? 0 : month + 1,
      year: month === 11 ? year + 1 : year,
      isCurrentMonth: false
    });
  }

  // Разбиваем на недели
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

function getSlotsForDate(date) {
  const day = date.getDate();
  const month = date.getMonth();
  const year = date.getFullYear();

  return BASE_SLOTS.map((time, idx) => {
    // Для 3 июня 2025 — как в макете (11:00 и 13:00 заняты)
    if (year === 2025 && month === 5 && day === 3) {
      const isBusy = time === '11:00' || time === '13:00';
      return { time, isBusy };
    }

    // Для остальных дней — детерминированное распределение
    const isBusy = (day + idx) % 4 === 0;
    return { time, isBusy };
  });
}

function findFirstSelectableDate(year, month) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    if (isDateSelectable(d, month, year, TODAY)) {
      return new Date(year, month, d);
    }
  }
  return null;
}

// ==================== 4. РЕНДЕР ====================

function renderCalendar() {
  calendarTitleEl.textContent = `${MONTHS_NOMINATIVE[state.currentMonth]} ${state.currentYear}`;

  const weeks = buildCalendarGrid(state.currentYear, state.currentMonth);
  const flatCells = weeks.flat();

  const html = flatCells.map((cell) => {
    const cellDate = new Date(cell.year, cell.month, cell.day);
    const selectable =
      cell.isCurrentMonth && isDateSelectable(cell.day, cell.month, cell.year, TODAY);

    const isSelected =
      state.selectedDate && compareDates(cellDate, state.selectedDate) === 0;

    let classes = 'day';
    if (!selectable) {
      classes += ' day--disabled';
    } else {
      classes += ' day--available';
    }
    if (isSelected) {
      classes += ' day--selected';
    }

    return `<button
      type="button"
      class="${classes}"
      data-day="${cell.day}"
      data-month="${cell.month}"
      data-year="${cell.year}"
      ${selectable ? '' : 'disabled'}
    >${cell.day}</button>`;
  }).join('');

  calendarDaysEl.innerHTML = html;

  // Вешаем обработчики заново после перерисовки
  calendarDaysEl.querySelectorAll('.day--available').forEach((btn) => {
    btn.addEventListener('click', handleDayClick);
  });
}

function renderTimeSlots() {
  if (!state.selectedDate) {
    state.slots = [];
    timeSlotsEl.innerHTML = '<p class="slots__empty">Выберите дату</p>';
    return;
  }

  state.slots = getSlotsForDate(state.selectedDate);

  const html = state.slots.map((slot) => {
    if (slot.isBusy) {
      return `<button type="button" class="slot slot--busy" disabled>
        <span class="slot__time">${slot.time}</span>
        <span class="slot__status">Занято</span>
      </button>`;
    }

    const selectedClass = state.selectedTime === slot.time ? ' slot--selected' : '';
    return `<button
      type="button"
      class="slot slot--free${selectedClass}"
      data-time="${slot.time}"
    >${slot.time}</button>`;
  }).join('');

  timeSlotsEl.innerHTML = html;

  // Вешаем обработчики заново после перерисовки
  timeSlotsEl.querySelectorAll('.slot--free').forEach((btn) => {
    btn.addEventListener('click', handleSlotClick);
  });
}

function updateBottomBar() {
  if (state.selectedDate) {
    const d = state.selectedDate;
    const dayNum = d.getDate();
    const monthName = MONTHS_GENITIVE[d.getMonth()];
    const year = d.getFullYear();
    const weekday = DAYS_OF_WEEK[d.getDay()];

    summaryDateEl.textContent = `${dayNum} ${monthName} ${year}, ${weekday}`;
  } else {
    summaryDateEl.textContent = 'Дата не выбрана';
  }

  summaryTimeEl.textContent = state.selectedTime ? state.selectedTime : '—';
}

// ==================== 5. ОБРАБОТЧИКИ ====================

function handleDayClick(event) {
  const btn = event.currentTarget; // именно currentTarget, а не target
  const day = Number(btn.dataset.day);
  const month = Number(btn.dataset.month);
  const year = Number(btn.dataset.year);

  state.selectedDate = new Date(year, month, day);
  state.selectedTime = null; // обязательно сбрасываем время при смене дня

  renderCalendar();
  renderTimeSlots();
  updateBottomBar();
}

function handleSlotClick(event) {
  const btn = event.currentTarget;
  state.selectedTime = btn.dataset.time;

  renderTimeSlots();
  updateBottomBar();
}

function changeMonth(delta) {
  let newMonth = state.currentMonth + delta;
  let newYear = state.currentYear;

  if (newMonth < 0) {
    newMonth = 11;
    newYear -= 1;
  } else if (newMonth > 11) {
    newMonth = 0;
    newYear += 1;
  }

  state.currentMonth = newMonth;
  state.currentYear = newYear;

  // При смене месяца выбираем первый доступный день (или null, если месяц полностью в прошлом)
  state.selectedDate = findFirstSelectableDate(newYear, newMonth);
  state.selectedTime = null;

  renderCalendar();
  renderTimeSlots();
  updateBottomBar();
}

function handleConfirmClick() {
  if (!state.selectedDate || !state.selectedTime) {
    alert('Пожалуйста, выберите дату и время');
    return;
  }
  const dateText = summaryDateEl.textContent;
  alert(`Вы записаны: ${dateText} в ${state.selectedTime}`);
}

// ==================== 6. ИНИЦИАЛИЗАЦИЯ ====================

function init() {
  calendarTitleEl = document.getElementById('calendar-title');
  calendarDaysEl = document.getElementById('calendar-days');
  timeSlotsEl = document.getElementById('time-slots');
  summaryDateEl = document.getElementById('summary-date');
  summaryTimeEl = document.getElementById('summary-time');
  prevMonthBtn = document.getElementById('prev-month');
  nextMonthBtn = document.getElementById('next-month');
  confirmBtn = document.getElementById('confirm-btn');

  // Обработчики навигации по месяцам
  prevMonthBtn.addEventListener('click', () => changeMonth(-1));
  nextMonthBtn.addEventListener('click', () => changeMonth(1));
  confirmBtn.addEventListener('click', handleConfirmClick);

  // Первый рендер
  renderCalendar();
  renderTimeSlots();
  updateBottomBar();
}

document.addEventListener('DOMContentLoaded', init);