from collections.abc import Generator

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.core.config import Settings, settings


def create_db_engine(app_settings: Settings) -> Engine:
    """Create a SQLAlchemy engine using NullPool in serverless production."""
    if app_settings.environment.lower() == "production":
        return create_engine(
            app_settings.database_url,
            poolclass=NullPool,
            pool_pre_ping=True,
        )
    return create_engine(
        app_settings.database_url,
        pool_pre_ping=True,
        pool_recycle=300,
    )


engine = create_db_engine(settings)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, class_=Session)


def get_db() -> Generator[Session, None, None]:
    """Yield a database session and ensure it closes after the request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
