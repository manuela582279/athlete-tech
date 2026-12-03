# ATHLETE-TECH

Plataforma profissional de analise tecnica de movimento esportivo com IA.

## Visao do sistema

Fluxo principal:

1. Usuario faz upload do video (frontend React)
2. FastAPI recebe arquivo e inicia processamento em background
3. OpenCV extrai frames
4. MediaPipe Pose detecta landmarks
5. Servico biomecanico calcula angulos e indices
6. Groq interpreta os dados e gera feedback tecnico
7. Dashboard exibe metricas, status e recomendacoes

## Stack utilizada

### Frontend
- React + Vite
- TailwindCSS
- Framer Motion
- Axios
- React Router DOM

### Backend
- Python + FastAPI
- OpenCV
- MediaPipe Pose
- NumPy
- Pandas
- API Groq (llama-3.3-70b-versatile)

## Estrutura de pastas

```txt
athlete-tech/
├── src/
│   ├── components/
│   ├── context/
│   ├── pages/
│   │   ├── BiomechanicsLab/
│   │   ├── UploadAnalysis/
│   │   ├── Analyses/
│   │   └── ...
│   ├── services/
│   │   ├── api.js
│   │   └── biomechanicsAI.js
│   └── styles/
├── backend/
│   ├── app/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── ai/
│   │   ├── video_processing/
│   │   ├── schemas/
│   │   ├── utils/
│   │   └── main.py
│   ├── requirements.txt
│   └── .env.example
└── ...
```

## Arquitetura tecnica

### Frontend (camada de experiencia)
- Pagina Biomechanics Lab focada em upload, monitoramento de status e resultado tecnico.
- Polling automatico para analises em processamento.
- Visual premium com cards, glassmorphism, gradientes e animacoes com Framer Motion.
- Servico dedicado `biomechanicsAI.js` desacoplado do servico legado.

### Backend (camada de processamento)
- `routes/analysis_routes.py`: endpoints REST de upload/listagem/detalhe.
- `services/analysis_service.py`: orquestracao de pipeline e armazenamento em memoria.
- `video_processing/pose_extractor.py`: extração de landmarks e dados biomecanicos por frame.
- `services/biomechanics_service.py`: calculo de angulo do joelho, inclinacao de tronco, estabilidade e score.
- `ai/groq_client.py`: interpretacao textual via Groq com fallback local robusto.

## Endpoints principais

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/analysis/upload`
- `GET /api/v1/analysis`
- `GET /api/v1/analysis/{analysis_id}`
- `GET /health`

## Setup frontend

```bash
npm install
npm run dev
```

## Setup backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

## Variaveis de ambiente

### Frontend (`.env`)

```env
VITE_API_URL=/api
VITE_BIOMECH_API_URL=http://localhost:8000/api/v1
```

### Backend (`backend/.env`)

```env
APP_NAME=ATHLETE-TECH API
APP_ENV=development
APP_PORT=8000
FRONTEND_ORIGIN=http://localhost:5173
AUTH_DATABASE_PATH=./data/athlete_tech.sqlite3
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
GROQ_BASE_URL=https://api.groq.com/openai/v1
```

## Decisoes tecnicas

- Background processing no FastAPI para nao bloquear requisicao de upload.
- Fallback local no modulo de IA para manter operacao mesmo sem chave Groq.
- Separacao clara por dominio (routes/services/ai/video_processing/utils) para escalabilidade.
- Estrutura preparada para migrar de memoria para banco + fila (PostgreSQL + Redis/Celery) sem alterar contrato da API.
- Contas ficam em SQLite durante o desenvolvimento; emails sao unicos e senhas sao armazenadas como hash com salt.

## Proximos passos recomendados

1. Persistir analises em banco relacional e armazenar videos/overlays em object storage.
2. Adicionar fila assíncrona (Celery + Redis) para throughput de producao.
3. Gerar overlays renderizados em video final (ffmpeg) para playback visual.
4. Adicionar comparacao temporal atleta vs atleta e atleta vs benchmark.
5. Criar suite de testes automatizados (pytest no backend e vitest no frontend).
