import os
import sys
from pathlib import Path

# Les tests n'ont besoin ni de PostgreSQL ni du modèle d'embeddings.
os.environ.setdefault("DATABASE_URL", "postgresql+psycopg://user:pass@localhost:5432/test")
os.environ.setdefault("SECRET_KEY", "test-secret-key-test-secret-key-1234")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
