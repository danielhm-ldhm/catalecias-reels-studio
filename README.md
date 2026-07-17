# Catalecias Reels System

Sistema de generación de contenido con IA para reels de video (Instagram, TikTok). Backend en Python/FastAPI + frontend en Next.js.

---

## Requisitos previos

- Python 3.11+
- Node.js 20+
- npm 10+

---

## Configuración inicial

### 1. Variables de entorno

```bash
# Backend
cp backend/.env.example backend/.env
# Editar backend/.env con tus claves (OPENAI_API_KEY, DATABASE_URL)

# Frontend
cp frontend/.env.local.example frontend/.env.local
# Editar frontend/.env.local si el backend corre en un puerto distinto
```

### 2. Backend (Python / FastAPI)

```bash
cd backend

# Crear y activar entorno virtual
python -m venv .venv
source .venv/bin/activate        # Mac/Linux
# .venv\Scripts\activate         # Windows

# Instalar dependencias
pip install -r requirements.txt
```

### 3. Frontend (Next.js)

```bash
cd frontend
npm install
```

---

## Levantar el proyecto

Abrir dos terminales:

**Terminal 1 — Backend**
```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload
# API disponible en http://localhost:8000
# Docs interactivos en http://localhost:8000/docs
```

**Terminal 2 — Frontend**
```bash
cd frontend
npm run dev
# App disponible en http://localhost:3000
```

---

## Comandos útiles

### Backend
```bash
pytest                                          # Todos los tests
pytest tests/path/test_file.py -k "test_name" # Test específico
```

### Frontend
```bash
npm run build   # Build de producción
npm run lint    # Verificar ESLint
npm run test    # Jest
```

---

## Estructura del proyecto

```
catalecias-reels-system/
├── backend/
│   ├── app/
│   │   ├── main.py          # Entrada FastAPI
│   │   ├── core/config.py   # Configuración y variables de entorno
│   │   ├── routers/         # Endpoints HTTP
│   │   ├── services/        # Lógica de negocio e integraciones IA
│   │   └── models/          # Modelos Pydantic
│   ├── tests/
│   └── requirements.txt
└── frontend/
    ├── app/                 # Next.js App Router (layout, páginas)
    ├── components/          # Componentes React reutilizables
    └── lib/api.ts           # Cliente HTTP hacia el backend
```
