import React, { useState, useEffect } from 'react';
import { fetchToday, fetchSlots } from './api.js';

// ==================== 1. ДАННЫЕ И КОНСТАНТЫ ====================
const MONTHS_NOMINATIVE = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

const MONTHS_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
];

const DAYS_OF_WEEK = [
  'воскресенье', 'понедельник', 'вторник', 'среда',
  'четверг', 'пятница', 'суббота'
];

const BLOCKED_DATES = ['2025-06-07', '2025-06-08'];

// ==================== 2. ЧИСТЫЕ ФУНКЦИИ ====================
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
  if (!today) return false;
  const date = new Date(year, month, day);
  if (compareDates(date, today) < 0) return false;
  if (BLOCKED_DATES.includes(formatDateKey(date))) return false;
  return true;
}

function buildCalendarGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    cells.push({
      day: daysInPrevMonth - i,
      month: month === 0 ? 11 : month - 1,
      year: month === 0 ? year - 1 : year,
      isCurrentMonth: false
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, month, year, isCurrentMonth: true });
  }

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

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

function findFirstSelectableDate(year, month, today) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    if (isDateSelectable(d, month, year, today)) {
      return new Date(year, month, d);
    }
  }
  return null;
}

// ==================== 3. КОМПОНЕНТ ПРИЛОЖЕНИЯ ====================
export default function App() {
  // Состояние загрузки "сегодня"
  const [today, setToday] = useState(null);
  const [todayLoading, setTodayLoading] = useState(true);
  const [todayError, setTodayError] = useState(null);

  // Состояние календаря
  const [currentYear, setCurrentYear] = useState(2025);
  const [currentMonth, setCurrentMonth] = useState(5);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);

  // Состояние слотов
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(null);

  // 1. Загрузка "сегодня" при открытии страницы
  useEffect(() => {
    let isCancelled = false;

    setTodayLoading(true);
    setTodayError(null);

    fetchToday()
      .then((data) => {
        if (isCancelled) return;
        const parsedToday = new Date(data.year, data.month, data.day);
        setToday(parsedToday);
        setCurrentYear(data.year);
        setCurrentMonth(data.month);
        setSelectedDate(parsedToday);
        setSelectedTime(null);
      })
      .catch((err) => {
        if (isCancelled) return;
        setTodayError(err.message || 'Не удалось загрузить данные');
      })
      .finally(() => {
        if (!isCancelled) setTodayLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  // 2. Загрузка слотов при смене выбранного дня
  useEffect(() => {
    if (!selectedDate) return;

    let isCancelled = false;
    const currentKey = formatDateKey(selectedDate);

    setSlotsLoading(true);
    setSlotsError(null);

    fetchSlots(selectedDate)
      .then((data) => {
        if (isCancelled) return;

        // Защита от гонок: сравниваем дату из ответа с текущей выбранной
        if (data.date && data.date !== currentKey) {
          return;
        }

        setSlots(data.slots || []);
      })
      .catch((err) => {
        if (isCancelled) return;
        setSlots([]);
        setSlotsError(err.message || 'Не удалось загрузить слоты');
      })
      .finally(() => {
        if (!isCancelled) setSlotsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [selectedDate]);

  // Обработчики
  const handleDayClick = (day, month, year) => {
    setSelectedDate(new Date(year, month, day));
    setSelectedTime(null);
  };

  const handleSlotClick = (time) => {
    setSelectedTime(time);
  };

  const changeMonth = (delta) => {
    if (!today) return;

    let newMonth = currentMonth + delta;
    let newYear = currentYear;

    if (newMonth < 0) {
      newMonth = 11;
      newYear -= 1;
    } else if (newMonth > 11) {
      newMonth = 0;
      newYear += 1;
    }

    setCurrentMonth(newMonth);
    setCurrentYear(newYear);

    const firstSelectable = findFirstSelectableDate(newYear, newMonth, today);
    setSelectedDate(firstSelectable);
    setSelectedTime(null);
  };

  const handleConfirmClick = () => {
    if (!selectedDate || !selectedTime) {
      alert('Пожалуйста, выберите дату и время');
      return;
    }
    const d = selectedDate;
    const dateStr = `${d.getDate()} ${MONTHS_GENITIVE[d.getMonth()]} ${d.getFullYear()}, ${DAYS_OF_WEEK[d.getDay()]}`;
    alert(`Вы записаны: ${dateStr} в ${selectedTime}`);
  };

  const weeks = buildCalendarGrid(currentYear, currentMonth);
  const flatCells = weeks.flat();

  return (
    <div className="app-wrapper">
      {/* Шапка */}
      <header className="header">
        <div className="container header__inner">
          <a href="#" className="logo" aria-label="На главную">
            <img src="/logo.png" alt="Логотип барбершопа" className="logo__img" />
          </a>
          <nav className="nav">
            <a href="#" className="nav__link">Услуги</a>
            <a href="#" className="nav__link">Галерея</a>
            <a href="#" className="nav__link">Команда</a>
            <a href="#" className="nav__link">Отзывы</a>
            <a href="#" className="nav__link">Контакты</a>
          </nav>
        </div>
      </header>

      {/* Прогресс-бар */}
      <section className="steps-bar" aria-label="Этапы записи">
        <div className="container steps">
          {[1, 2, 3, 4, 5].map((num) => (
            <div
              key={num}
              className={`step ${num === 3 ? 'step--active' : ''} ${num === 5 ? 'step--last' : ''}`}
            >
              <span className="step__num">{num}</span>
              {num < 5 && <span className="step__line"></span>}
            </div>
          ))}
        </div>
      </section>

      {/* Основной контент */}
      <main className="main">
        <div className="container">
          <h1 className="page-title">Выбор времени посещения</h1>

          {todayLoading && (
            <p className="status-text">Загрузка…</p>
          )}

          {todayError && (
            <div className="error-box">
              <p className="error-text">Ошибка: {todayError}</p>
              <button
                type="button"
                className="btn-retry"
                onClick={() => window.location.reload()}
              >
                Повторить
              </button>
            </div>
          )}

          {!todayLoading && !todayError && today && (
            <>
              <div className="booking-details">
                <p className="booking-details__item"><strong>Мастер:</strong> Дмитрий</p>
                <p className="booking-details__item">
                  <strong>Выбранные услуги:</strong> Мужская стрижка (ножницы + машинка), Камуфляж седины
                </p>
                <p className="booking-details__item"><strong>Стоимость:</strong> 3 700 ₽</p>
              </div>

              <div className="booking-grid">
                {/* Карточка календаря */}
                <section className="card calendar-card">
                  <div className="card__header">
                    <h2 className="card__title">
                      {MONTHS_NOMINATIVE[currentMonth]} {currentYear}
                    </h2>
                    <div className="calendar-nav">
                      <button
                        type="button"
                        className="calendar-nav__btn"
                        onClick={() => changeMonth(-1)}
                        aria-label="Предыдущий месяц"
                      >
                        &lsaquo;
                      </button>
                      <button
                        type="button"
                        className="calendar-nav__btn"
                        onClick={() => changeMonth(1)}
                        aria-label="Следующий месяц"
                      >
                        &rsaquo;
                      </button>
                    </div>
                  </div>

                  <div className="calendar">
                    <div className="calendar__weekdays">
                      <span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span>
                      <span>Пт</span><span>Сб</span><span>Вс</span>
                    </div>
                    <div className="calendar__days">
                      {flatCells.map((cell, idx) => {
                        const cellDate = new Date(cell.year, cell.month, cell.day);
                        const selectable =
                          cell.isCurrentMonth &&
                          isDateSelectable(cell.day, cell.month, cell.year, today);

                        const isSelected =
                          selectedDate && compareDates(cellDate, selectedDate) === 0;

                        let classes = 'day';
                        if (!selectable) classes += ' day--disabled';
                        else classes += ' day--available';
                        if (isSelected) classes += ' day--selected';

                        return (
                          <button
                            key={idx}
                            type="button"
                            className={classes}
                            disabled={!selectable}
                            onClick={() =>
                              selectable && handleDayClick(cell.day, cell.month, cell.year)
                            }
                          >
                            {cell.day}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Карточка времени */}
                <section className="card time-card">
                  <div className="card__header">
                    <h2 className="card__title">Доступное время</h2>
                  </div>

                  <div className="slots">
                    {slotsLoading && (
                      <p className="slots__empty">Загрузка слотов…</p>
                    )}

                    {!slotsLoading && slotsError && (
                      <p className="slots__error">Ошибка: {slotsError}</p>
                    )}

                    {!slotsLoading && !slotsError && slots.length === 0 && (
                      <p className="slots__empty">Выберите дату</p>
                    )}

                    {!slotsLoading &&
                      !slotsError &&
                      slots.map((slot) => {
                        if (!slot.available) {
                          return (
                            <button
                              key={slot.time}
                              type="button"
                              className="slot slot--busy"
                              disabled
                            >
                              <span className="slot__time">{slot.time}</span>
                              <span className="slot__status">Занято</span>
                            </button>
                          );
                        }

                        const selectedClass =
                          selectedTime === slot.time ? ' slot--selected' : '';

                        return (
                          <button
                            key={slot.time}
                            type="button"
                            className={`slot slot--free${selectedClass}`}
                            onClick={() => handleSlotClick(slot.time)}
                          >
                            {slot.time}
                          </button>
                        );
                      })}
                  </div>
                </section>
              </div>

              {/* Итог выбора */}
              <div className="selection-summary">
                <p className="selection-summary__row">
                  <strong>Дата:</strong>{' '}
                  {selectedDate
                    ? `${selectedDate.getDate()} ${MONTHS_GENITIVE[selectedDate.getMonth()]} ${selectedDate.getFullYear()}, ${DAYS_OF_WEEK[selectedDate.getDay()]}`
                    : 'Дата не выбрана'}
                </p>
                <p className="selection-summary__row">
                  <strong>Время:</strong> {selectedTime || '—'}
                </p>
              </div>

              {/* Кнопка */}
              <div className="action-block">
                <button
                  type="button"
                  className="btn-confirm"
                  onClick={handleConfirmClick}
                >
                  выбрать
                </button>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Подвал */}
      <footer className="footer">
        <div className="container">
          <div className="footer__top">
            <div className="footer__col footer__col--brand">
              <div className="footer-logo">
                <img
                  src="/logo.png"
                  alt="Логотип барбершопа"
                  className="footer-logo__img"
                />
              </div>
              <p className="footer__desc">Дружелюбное описание услуг</p>
            </div>
            <div className="footer__col">
              <h3 className="footer__heading">КОНТАКТЫ</h3>
              <ul className="footer__list">
                <li className="footer__item">
                  <svg
                    className="footer__icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 21C16 17 19 13.5 19 9.5C19 5.91 15.87 3 12 3C8.13 3 5 5.91 5 9.5C5 13.5 8 17 12 21Z" />
                    <circle cx="12" cy="9.5" r="2.5" />
                  </svg>
                  <span>ул. Садовая, 15, Москва</span>
                </li>
                <li className="footer__item footer__item--phone">
                  <svg
                    className="footer__icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M6.6 10.8C7.8 13.2 9.8 15.2 12.2 16.4L14.2 14.4C14.5 14.1 14.9 14 15.3 14.2C16.5 14.6 17.8 14.8 19 14.8C19.6 14.8 20 15.2 20 15.8V19C20 19.6 19.6 20 19 20C10.2 20 4 13.8 4 5C4 4.4 4.4 4 5 4H8.2C8.8 4 9.2 4.4 9.2 5C9.2 6.2 9.4 7.5 9.8 8.7C9.9 9.1 9.8 9.5 9.5 9.8L6.6 10.8Z" />
                  </svg>
                  <a href="tel:+74951234567" className="footer__phone">
                    +7 (495) 123-45-67
                  </a>
                </li>
              </ul>
            </div>
            <div className="footer__col">
              <h3 className="footer__heading">РЕЖИМ РАБОТЫ</h3>
              <p className="footer__schedule">Пн–Пт: 9:00 – 21:00</p>
              <p className="footer__schedule">Сб–Вс: 10:00 – 19:00</p>
            </div>
          </div>
          <div className="footer__bottom">
            <p className="footer__copy">© 2026. Все права защищены.</p>
            <a href="#" className="footer__policy">
              Политика конфиденциальности
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}