from fastapi import FastAPI, HTTPException, Depends
from sqlalchemy import create_engine, Column, Integer, String
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from typing import Optional

# ==================== НАСТРОЙКА БД (SQLITE + SQLALCHEMY) ====================
DATABASE_URL = "sqlite:///./salon.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}  # нужно для SQLite в FastAPI
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ==================== ЗАДАНИЕ 1. МОДЕЛЬ MASTER ====================
class Master(Base):
    __tablename__ = "masters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    specialization = Column(String, nullable=False)


# Создаём таблицу masters, если её ещё нет
Base.metadata.create_all(bind=engine)


# ==================== НАЧАЛЬНЫЕ ДАННЫЕ ====================
def seed_masters():
    db = SessionLocal()
    try:
        # Добавляем мастеров только если таблица пустая
        if db.query(Master).count() == 0:
            db.add_all([
                Master(name="Анна", specialization="Парикмахер"),
                Master(name="Мария", specialization="Визажист"),
            ])
            db.commit()
    finally:
        db.close()


seed_masters()


# ==================== ЗАВИСИМОСТЬ ДЛЯ ПОЛУЧЕНИЯ СЕССИИ БД ====================
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ==================== ПРИЛОЖЕНИЕ FASTAPI ====================
app = FastAPI(title="Salon API")


def master_to_dict(master: Master) -> dict:
    return {
        "id": master.id,
        "name": master.name,
        "specialization": master.specialization,
    }


# ==================== ЗАДАНИЕ 2. API ДЛЯ МАСТЕРОВ ====================

# GET /masters
# GET /masters?specialization=Парикмахер
@app.get("/masters")
def get_masters(
    specialization: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Master)

    if specialization:
        query = query.filter(Master.specialization == specialization)

    masters = query.all()
    return [master_to_dict(m) for m in masters]


# GET /masters/{master_id}
@app.get("/masters/{master_id}")
def get_master(master_id: int, db: Session = Depends(get_db)):
    master = db.query(Master).filter(Master.id == master_id).first()

    if master is None:
        raise HTTPException(status_code=404, detail="Master not found")

    return master_to_dict(master)