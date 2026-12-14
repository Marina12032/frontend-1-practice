from __future__ import annotations
from dataclasses import dataclass


# ==================== ВСПОМОГАТЕЛЬНЫЕ КЛАССЫ И ДАННЫЕ ====================


@dataclass
class Master:
    master_id: int
    name: str


@dataclass
class Service:
    service_id: int
    name: str
    price: int


MASTERS = [
    Master(1, "Дмитрий"),
    Master(2, "Алексей"),
]

SERVICES = [
    Service(1, "Мужская стрижка", 2500),
    Service(2, "Камуфляж седины", 1200),
]


def get_master(master_id: int) -> Master | None:
    for master in MASTERS:
        if master.master_id == master_id:
            return master
    return None


def get_service(service_id: int) -> Service | None:
    for service in SERVICES:
        if service.service_id == service_id:
            return service
    return None


# ==================== ЗАДАНИЕ 1. КЛАСС ЗАПИСИ ====================

class Appointment:
    def __init__(
        self,
        appointment_id: int,
        client_name: str,
        master_id: int,
        service_id: int,
        time: str,
    ):
        self.id = appointment_id
        self.client_name = client_name
        self.master_id = master_id
        self.service_id = service_id
        self.time = time

    def __repr__(self) -> str:
        return (
            f"Appointment(id={self.id}, client_name='{self.client_name}', "
            f"master_id={self.master_id}, service_id={self.service_id}, time='{self.time}')"
        )


# На случай опечатки в названии из задания ("Appoinment")
Appoinment = Appointment


# Список всех записей
appointments: list[Appointment] = []


# ==================== ЗАДАНИЕ 2. ПРОВЕРКА ЧАСОВ РАБОТЫ ====================

def is_valid_time_format(time_str: str) -> bool:
    """Проверяет, что строка времени в формате HH:MM и попадает в 08:00–20:00."""
    if not isinstance(time_str, str):
        return False

    parts = time_str.split(":")
    if len(parts) != 2:
        return False

    try:
        hours = int(parts[0])
        minutes = int(parts[1])
    except ValueError:
        return False

    if not (0 <= hours <= 23 and 0 <= minutes <= 59):
        return False

    total_minutes = hours * 60 + minutes
    # Рабочие часы: с 08:00 (480 мин) до 20:00 (1200 мин) включительно
    return 8 * 60 <= total_minutes <= 20 * 60


# ==================== ФУНКЦИЯ СОЗДАНИЯ ЗАПИСИ ====================

def create_appointment(
    client_name: str,
    master_id: int,
    service_id: int,
    time: str,
) -> Appointment | None:
    master = get_master(master_id)
    service = get_service(service_id)

    # Проверка существования мастера и услуги
    if master is None or service is None:
        return None

    # Проверка, что все поля заполнены
    if not client_name or not client_name.strip():
        return None
    if not time:
        return None

    # Бизнес-правило из Задания 2: только с 08:00 до 20:00
    if not is_valid_time_format(time):
        return None

    appointment = Appointment(
        appointment_id=len(appointments) + 1,
        client_name=client_name,
        master_id=master.master_id,
        service_id=service.service_id,
        time=time,
    )
    appointments.append(appointment)
    return appointment


# ==================== ПРОВЕРКА  ====================

if __name__ == "__main__":
    # 1. Создаём две корректные записи
    first_appointment = create_appointment("Иванова А.А.", 1, 1, "10:00")
    second_appointment = create_appointment("Петрова А.А.", 1, 1, "11:00")

    print("Список записей:")
    for appointment in appointments:
        print(appointment.client_name, appointment.time)

    print("Количество записей:", len(appointments))

    # 2. Некорректная запись: пустое имя
    no_correct_appointment = create_appointment("", 1, 1, "12:00")
    print("После пустого имени, количество записей:", len(appointments))

    # 3. Некорректная запись: время вне рабочих часов (00:00)
    no_correct_time = create_appointment("Сидорова А.А.", 1, 1, "00:00")
    print("После времени 00:00, количество записей:", len(appointments))