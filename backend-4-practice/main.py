from fastapi import FastAPI, HTTPException, Depends
from sqlalchemy import create_engine, Column, Integer, String, Float, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from pydantic import BaseModel, Field

# ==================== НАСТРОЙКА БД (SQLITE + SQLALCHEMY) ====================
DATABASE_URL = "sqlite:///./salon.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ==================== SQLALCHEMY-МОДЕЛИ ====================
class Master(Base):
    __tablename__ = "masters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    specialization = Column(String, nullable=False)


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)


class Service(Base):
    __tablename__ = "services"

    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(String, nullable=False)
    duration = Column(Integer, nullable=False)
    price = Column(Float, nullable=False)


# Создаём таблицы, если их ещё нет
Base.metadata.create_all(bind=engine)


# ==================== НАЧАЛЬНЫЕ ДАННЫЕ ====================
def seed_data():
    db = SessionLocal()
    try:
        if db.query(Category).count() == 0:
            db.add_all([
                Category(id=1, name="Стрижки и укладки"),
                Category(id=2, name="Маникюр и педикюр"),
                Category(id=3, name="Брови и ресницы"),
                Category(id=4, name="Спа-процедуры"),
            ])

        if db.query(Master).count() == 0:
            db.add_all([
                Master(id=1, name="Анна", specialization="Парикмахер"),
                Master(id=2, name="Мария", specialization="Визажист"),
            ])

        db.commit()
    finally:
        db.close()


seed_data()


# ==================== ЗАВИСИМОСТЬ ДЛЯ СЕССИИ БД ====================
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ==================== ЗАДАНИЕ 1. PYDANTIC-МОДЕЛЬ ====================
class ServiceCreate(BaseModel):
    categoryId: int = Field(..., gt=0, description="ID категории услуги")
    title: str = Field(..., min_length=1, max_length=100, description="Название услуги")
    desc: str = Field(..., min_length=1, max_length=100, description="Описание услуги")
    duration: int = Field(..., ge=30, le=180, description="Продолжительность в минутах (30–180)")
    price: float = Field(..., gt=0, description="Стоимость услуги (больше 0)")


# ==================== ПРИЛОЖЕНИЕ FASTAPI ====================
app = FastAPI(title="Salon API")


def master_to_dict(master: Master) -> dict:
    return {
        "id": master.id,
        "name": master.name,
        "specialization": master.specialization,
    }


def service_to_dict(service: Service) -> dict:
    return {
        "id": service.id,
        "categoryId": service.category_id,
        "title": service.title,
        "desc": service.description,
        "duration": service.duration,
        "price": service.price,
    }


# ==================== ЭНДПОИНТЫ ПРЕДЫДУЩИХ ПРАКТИК (оставлены для совместимости) ====================
@app.get("/masters")
def get_masters(specialization: str = None, db: Session = Depends(get_db)):
    query = db.query(Master)
    if specialization:
        query = query.filter(Master.specialization == specialization)
    return [master_to_dict(m) for m in query.all()]


@app.get("/masters/{master_id}")
def get_master(master_id: int, db: Session = Depends(get_db)):
    master = db.query(Master).filter(Master.id == master_id).first()
    if master is None:
        raise HTTPException(status_code=404, detail="Master not found")
    return master_to_dict(master)


# ==================== ЗАДАНИЕ 2. POST /services ====================
@app.post("/services", status_code=201)
def create_service(payload: ServiceCreate, db: Session = Depends(get_db)):
    # Проверяем, что категория существует
    category = db.query(Category).filter(Category.id == payload.categoryId).first()
    if category is None:
        raise HTTPException(status_code=404, detail="Category not found")

    # Создаём услугу в БД
    service = Service(
        category_id=payload.categoryId,
        title=payload.title,
        description=payload.desc,
        duration=payload.duration,
        price=payload.price,
    )
    db.add(service)
    db.commit()
    db.refresh(service)

    return service_to_dict(service)


# Дополнительно: чтобы можно было посмотреть список услуг в браузере
@app.get("/services")
def get_services(db: Session = Depends(get_db)):
    services = db.query(Service).all()
    return [service_to_dict(s) for s in services]