"""Teste un par un les éléments nécessaires à l'upload.

    cd backend
    python -m scripts.diagnostic
"""
import traceback

from sqlalchemy import inspect, text


def step(name, fn):
    try:
        result = fn()
        print(f"[OK]     {name}" + (f" -> {result}" if result else ""))
        return True
    except Exception:
        print(f"[ERREUR] {name}")
        traceback.print_exc(limit=2)
        return False


def check_db():
    from app.database.connection import engine
    with engine.connect() as c:
        c.execute(text("SELECT 1"))
        ext = c.execute(text("SELECT extname FROM pg_extension WHERE extname='vector'")).first()
    if not ext:
        raise RuntimeError("extension pgvector absente (utilise l'image pgvector/pgvector:pg16)")
    return "connexion et pgvector OK"


def check_columns():
    from app.database.connection import engine
    insp = inspect(engine)
    expected = {
        "documents": {"owner_id", "size_bytes", "total_pages", "summary"},
        "users": {"email", "hashed_password", "role"},
        "chat_messages": {"question", "status"},
        "document_chunks": {"embedding"},
    }
    problems = []
    for table, cols in expected.items():
        if not insp.has_table(table):
            problems.append(f"table {table} absente")
            continue
        missing = cols - {c["name"] for c in insp.get_columns(table)}
        if missing:
            problems.append(f"{table}: colonnes manquantes {sorted(missing)}")
    if problems:
        raise RuntimeError("; ".join(problems) + "  ->  arrête uvicorn puis lance: python -m scripts.reset_db")
    return "tables à jour"


def check_pdf_lib():
    import fitz
    return f"PyMuPDF {fitz.__doc__.splitlines()[0] if fitz.__doc__ else 'OK'}"


def check_embeddings():
    from app.services.embedding_service import generate_embeddings
    vec = generate_embeddings(["bonjour"])[0]
    if len(vec) != 384:
        raise RuntimeError(f"dimension {len(vec)} au lieu de 384")
    return "modèle chargé, dimension 384"


if __name__ == "__main__":
    print("Diagnostic MediDoc AI\n")
    step("1. Base de données", check_db)
    step("2. Structure des tables", check_columns)
    step("3. Lecture PDF (PyMuPDF)", check_pdf_lib)
    step("4. Modèle d'embeddings (1er lancement : téléchargement)", check_embeddings)