# ATHLETE-TECH Backend (FastAPI)

API para analise biomecanica de videos com OpenCV + MediaPipe Pose e interpretacao textual com Groq.

## Estrutura

- app/main.py: inicializacao da API
- app/routes: endpoints HTTP
- app/services: regras de negocio
- app/ai: integracao com API Groq
- app/video_processing: pipeline de extração de landmarks e frame metrics
- app/utils: utilitarios matematicos
- app/schemas: contratos de entrada e saida
- app/database.py: banco SQLite para contas de usuario

## Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

O cadastro usa SQLite e cria `backend/data/athlete_tech.sqlite3` automaticamente.
O caminho pode ser alterado com `AUTH_DATABASE_PATH`. O banco nao deve ser
versionado; em producao, configure um caminho em armazenamento persistente.

## Endpoint principal

- POST /api/v1/auth/register: valida os dados e cria uma conta com email unico
- POST /api/v1/auth/login: valida email e senha cadastrados
- POST /api/v1/analysis/upload
  - multipart/form-data
  - fields: athlete_id, file

- GET /api/v1/analysis
- GET /api/v1/analysis/{analysis_id}
- GET /health

## Observacoes

- A API processa o video em background task.
- Se GROQ_API_KEY nao estiver configurada, usa fallback local de feedback tecnico.
- Para producao, recomenda-se trocar armazenamento em memoria por banco de dados (PostgreSQL + Redis queue).
