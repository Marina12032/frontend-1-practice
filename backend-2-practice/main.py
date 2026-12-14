from fastapi import FastAPI, HTTPException

app = FastAPI(title="Salon API")

# ==================== ДАННЫЕ ====================
categories = [
    {"id": 1, "name": "Стрижки и укладки"},
    {"id": 2, "name": "Маникюр и педикюр"},
    {"id": 3, "name": "Брови и ресницы"},
    {"id": 4, "name": "Спа-процедуры"},
]

# Услуги привязаны к категориям через category_id.
services = [
    # id=1 — Стрижки и укладки 
    {"id": 1, "name": "Женская стрижка", "category_id": 1},
    {"id": 2, "name": "Мужская стрижка", "category_id": 1},
    {"id": 3, "name": "Укладка", "category_id": 1},
    {"id": 4, "name": "Окрашивание", "category_id": 1},
    {"id": 5, "name": "Камуфляж седины", "category_id": 1},
    # id=2 — Маникюр и педикюр 
    {"id": 6, "name": "Маникюр классический", "category_id": 2},
    {"id": 7, "name": "Маникюр аппаратный", "category_id": 2},
    {"id": 8, "name": "Педикюр", "category_id": 2},
    {"id": 9, "name": "Покрытие гель-лак", "category_id": 2},
    {"id": 10, "name": "Дизайн ногтей", "category_id": 2},
    # id=3 — Брови и ресницы (4 услуги)
    {"id": 11, "name": "Коррекция бровей", "category_id": 3},
    {"id": 12, "name": "Окрашивание бровей", "category_id": 3},
    {"id": 13, "name": "Ламинирование бровей", "category_id": 3},
    {"id": 14, "name": "Наращивание ресниц", "category_id": 3},
    # id=4 — Спа-процедуры (4 услуги)
    {"id": 15, "name": "Массаж лица", "category_id": 4},
    {"id": 16, "name": "Пилинг", "category_id": 4},
    {"id": 17, "name": "Обёртывание", "category_id": 4},
    {"id": 18, "name": "Уход за кожей", "category_id": 4},
]


def get_category_with_count(category: dict) -> dict:
    """Возвращает категорию с подсчитанным количеством услуг."""
    count = sum(
        1 for service in services if service["category_id"] == category["id"]
    )
    return {
        "id": category["id"],
        "name": category["name"],
        "servicesCount": count,
    }


# ==================== ЗАДАНИЕ 1 ====================
@app.get("/categories")
def list_categories():
    return [get_category_with_count(cat) for cat in categories]


# ==================== ЗАДАНИЕ 2 ====================
@app.get("/categories/{category_id}")
def get_category(category_id: int):
    for category in categories:
        if category["id"] == category_id:
            return get_category_with_count(category)

    raise HTTPException(status_code=404, detail="Category not found")