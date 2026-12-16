"""Réinitialise la base (DEV uniquement) : supprime TOUT puis recrée les tables.

Arrête uvicorn et ferme pgAdmin/DBeaver avant de lancer :
    cd backend
    python -m scripts.reset_db
"""
from sqlalchemy import text

from app.database.connection import Base, engine
from app import models  # noqa: F401

# On vide complètement le schéma : cela supprime aussi d'anciennes tables
# qui ne figurent plus dans les modèles.
with engine.begin() as connection:
    # Ferme les autres connexions ouvertes sur cette base (elles bloquent la suppression)
    connection.execute(text(
        "SELECT pg_terminate_backend(pid) FROM pg_stat_activity "
        "WHERE datname = current_database() AND pid <> pg_backend_pid()"
    ))

with engine.begin() as connection:
    connection.execute(text("DROP SCHEMA public CASCADE"))
    connection.execute(text("CREATE SCHEMA public"))
    connection.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))

Base.metadata.create_all(bind=engine)

with engine.connect() as connection:
    tables = connection.execute(text(
        "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1"
    )).scalars().all()
print("Base réinitialisée. Tables créées :", ", ".join(tables))