# MediDoc AI

RAG sur PDF médicaux avec vérification agentique : Recherche → Génération → Vérification → Correction ou abstention.

## Lancer (développement)

### Backend
```bash
cd backend
python -m venv venv && venv\Scripts\activate        # Windows
pip install -r requirements.txt
cp .env.example .env                                  # puis remplir SECRET_KEY, ADMIN_EMAIL, ANTHROPIC_API_KEY
python -m scripts.reset_db                            # UNE fois : recrée les tables (nouvelles colonnes)
uvicorn app.main:app --reload                         # Swagger : http://localhost:8000/docs
```
### Frontend
```bash
cd frontend && npm install && npm run dev             # http://localhost:5173
```
### Tests et évaluation
```bash
cd backend && python -m pytest tests -q
EVAL_EMAIL=... EVAL_PASSWORD=... python -m scripts.evaluate   # compare RAG classique / agentique
```
Docker : `docker compose up --build` (PostgreSQL + pgvector + API).

## Rôles
Le compte dont l'e-mail égale `ADMIN_EMAIL` reçoit le rôle `admin` à l'inscription (page Administration).
