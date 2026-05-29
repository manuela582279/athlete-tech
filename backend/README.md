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

## Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

## Endpoint principal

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

## Deploy / Produção

Recomendações rápidas para colocar o backend em produção (nota: a Vercel é ideal para o frontend; recomendamos hospedar o backend em Render / Fly / Railway / Heroku ou como container em um serviço que aceite Docker):

- Usar um host que suporte Python/ASGI (Render, Fly, Railway, Heroku, AWS ECS, DigitalOcean App Platform).
- Há um `Dockerfile` e um `Procfile` no diretório `backend/` para facilitar deploys containerizados ou via Heroku/Render.
- Para ambientes que usam `PORT` (Render/Heroku), o `Procfile` já define o comando: `gunicorn -k uvicorn.workers.UvicornWorker app.main:app --bind 0.0.0.0:$PORT`.

Exemplo (usando Docker localmente):

```bash
cd backend
docker build -t athlete-tech-backend .
docker run -p 8000:8000 --env-file .env athlete-tech-backend
```

Exemplo (deploy no Render):

1. Crie um novo serviço Web em Render e conecte ao repositório.
2. Comando de build: `pip install -r requirements.txt`
3. Comando de start: `gunicorn -k uvicorn.workers.UvicornWorker app.main:app --bind 0.0.0.0:$PORT --workers 1`
4. Configure variáveis de ambiente (`.env` keys): `GROQ_API_KEY`, `FRONTEND_ORIGINS` (ex: `https://meu-app.vercel.app,http://localhost:5173`).

Notas sobre a Vercel:

- A Vercel é ideal para hospedar o *frontend* React/Vite. Ela não é a opção mais direta para rodar um serviço FastAPI com processamento pesado (long-running processes) — prefira Render/Fly/Railway ou deploy via Docker.
- Caso queira usar Vercel apenas para frontend, configure `FRONTEND_ORIGINS` no backend para incluir a URL do site Vercel.

Se quiser, eu posso:

- Gerar um `vercel.json` e explicar como configurar o projeto frontend no Vercel.
- Ajudar a configurar um serviço no Render (ou Docker) com as variáveis de ambiente prontas.

## Opções 100% grátis (rápido para demos)

1) Frontend na Vercel + Backend local via ngrok (útil para demos rápidas sem custo):

 - No frontend (Vercel), configure a variável de ambiente `VITE_BIOMECH_API_URL` apontando para a URL pública do ngrok (ex: `https://abcd1234.ngrok.io/api/v1`).
 - No backend, execute:
 - No backend, execute:

```bash
cd backend
source .venv/bin/activate
bash scripts/start-dev-ngrok.sh
```

 - Copie a URL pública do ngrok (dashboard em http://127.0.0.1:4040) e configure `VITE_BIOMECH_API_URL` no painel do Vercel.

## Usando Supabase como banco de dados (grátis no plano básico)

Se quiser persistir as análises em um banco gerenciado, o Supabase é uma ótima opção gratuita para começar. As alterações já adicionaram um cliente opcional em `backend/app/db/supabase_client.py`.

Passos resumidos:

1. Crie uma conta em https://supabase.com e crie um novo projeto.
2. No dashboard do Supabase, pegue `SUPABASE_URL` e `SUPABASE_KEY` (service_role key não é necessária; use a anon/public key apenas para testes).
3. Crie uma tabela `analyses` com colunas compatíveis. Exemplo SQL:

```sql
create table analyses (
  id text primary key,
  athlete_id text,
  file_name text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  frame_summary jsonb,
  biomechanics jsonb,
  ai_feedback jsonb,
  warnings text[],
  error_message text
);
```

4. No seu `.env` (ou nas vars do host), configure:

```
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_KEY=public-anon-key
```

5. Ao iniciar o backend, se `SUPABASE_URL` e `SUPABASE_KEY` estiverem configurados, o serviço irá automaticamente inserir/atualizar registros na tabela `analyses`.

Limitações e segurança:

- Em produção, prefira usar uma chave com permissões adequadas e regras RLS no Supabase para proteger dados.
- O cliente Supabase foi adicionado como opcional; se as variáveis não estiverem presentes, o projeto continua usando armazenamento em memória.


2) Deploy gratuito (com limites) usando Fly.io (recomendado para backend público sem manter máquina local):

 - Instale `flyctl` e crie conta gratuita: https://fly.io
 - No diretório `backend/`, rode:

```bash
flyctl launch --name athlete-tech-backend --image ""
# ou para usar Dockerfile:
flyctl deploy
```

 - Configure secrets/vars:

```bash
flyctl secrets set GROQ_API_KEY="<key>" FRONTEND_ORIGINS="https://meu-app.vercel.app"
```

Notas:

 - O `Dockerfile` e `fly.toml` já estão incluídos em `backend/`.
 - A camada gratuita do Fly.io tem limites e políticas de uso; para cargas pesadas, considere um plano pago.

