// Запрос «сегодня» с сервера
export async function fetchToday() {
  const response = await fetch('/api/booking/today');

  if (!response.ok) {
    throw new Error(`Ошибка загрузки даты (${response.status})`);
  }

  return response.json();
}

// Запрос слотов на выбранную дату
export async function fetchSlots(date) {
  const day = date.getDate();
  const month = date.getMonth(); // 0-индексный
  const year = date.getFullYear();

  const response = await fetch(
    `/api/slots?day=${day}&month=${month}&year=${year}`
  );

  if (!response.ok) {
    let message = `Ошибка загрузки слотов (${response.status})`;
    try {
      const errorData = await response.json();
      if (errorData?.error) {
        message = errorData.error;
      }
    } catch {
      // если тело не JSON — оставляем стандартное сообщение
    }
    throw new Error(message);
  }

  return response.json();
}