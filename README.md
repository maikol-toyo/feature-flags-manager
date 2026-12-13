# Feature Flags Manager

Servicio distribuido SOA/REST de gestión centralizada y evaluación determinística de **Feature Flags** (estilo *Mini LaunchDarkly*), desarrollado para la asignatura de **Sistemas Distribuidos**.

- **Backend (`FeatureFlagsManager/`):** API REST en **.NET 10**, arquitectura en 3 capas (`Core`, `Infrastructure`, `Api`), OpenAPI y persistencia en **SQLite** con Entity Framework Core.
- **Frontend (`frontend/`):** SPA en **React 19 + TypeScript + Vite + Tailwind CSS 4**, con panel de gestión CRUD, simulador de evaluación en vivo y aplicación cliente de demostración (*NovaShop*).
- **Documentación (`docs/`):** Memoria completa del proyecto, requisitos, modelado del dominio y diagramas PlantUML.

---

## Documentación del Proyecto

Toda la documentación académica y técnica se encuentra organizada en [`docs/`](docs/README.md):

| Recurso | Enlace | Descripción |
| :--- | :--- | :--- |
| **Índice de documentación** | [`docs/README.md`](docs/README.md) | Mapa completo de capítulos, diagramas y guía de exportación a PDF |
| **Memoria consolidada (PDF)** | [`docs/memoria-completa.md`](docs/memoria-completa.md) | Documento único listo para exportar a PDF |
| **01. Introducción y Requisitos** | [`docs/01-introduccion-y-requisitos.md`](docs/01-introduccion-y-requisitos.md) | Objetivos, cumplimiento de consigna, `RF-01` a `RF-08` y RNF |
| **02. Modelado del Dominio** | [`docs/02-modelado-del-dominio.md`](docs/02-modelado-del-dominio.md) | Glosario, reglas de negocio y diagramas de Clases, Estados, Casos de Uso y Actividad |
| **03. Arquitectura SOA / REST** | [`docs/03-arquitectura-del-sistema.md`](docs/03-arquitectura-del-sistema.md) | Arquitectura en 3 capas, diagrama esquemático, contrato API y algoritmo SHA-256 |
| **04. Implementación** | [`docs/04-implementacion-servidor-y-cliente.md`](docs/04-implementacion-servidor-y-cliente.md) | Stack, paquetes NuGet/npm, diccionario de datos SQLite y vistas SPA |
| **05. Asincronía y Concurrencia** | [`docs/05-asincronia-y-recurso-compartido.md`](docs/05-asincronia-y-recurso-compartido.md) | Asincronía de principio a fin (`async`/`await`, EF Core Async, `Promise.all`) y gestión de `featureflags.db` |
| **06. Despliegue y Trabajo Futuro** | [`docs/06-despliegue-guia-demo-y-futuro.md`](docs/06-despliegue-guia-demo-y-futuro.md) | Arranque local, guión de demo de 10 minutos, limitaciones y evolución |

### Diagramas (`docs/diagramas/` y `docs/imagenes/`)

- **Diagrama de Clases (Modelo del Dominio):** [SVG](docs/imagenes/diagrama-clases.svg) · [PlantUML](docs/diagramas/diagrama-clases.puml)
- **Diagrama de Estados (`FeatureFlag`):** [SVG](docs/imagenes/diagrama-estados-featureflag.svg) · [PlantUML](docs/diagramas/diagrama-estados-featureflag.puml)
- **Diagrama de Actores y Casos de Uso:** [SVG](docs/imagenes/diagrama-casos-uso.svg) · [PlantUML](docs/diagramas/diagrama-casos-uso.puml)
- **Diagrama Esquemático de la Arquitectura (SOA / REST):** [SVG](docs/imagenes/diagrama-arquitectura.svg) · [PlantUML](docs/diagramas/diagrama-arquitectura.puml)
- **Diagrama de Actividad — Motor de Evaluación:** [SVG](docs/imagenes/diagrama-actividad-evaluacion.svg) · [PlantUML](docs/diagramas/diagrama-actividad-evaluacion.puml)

---

## Estructura del repositorio

```text
feature-flags-manager/
├── FeatureFlagsManager/            # Backend API REST (.NET 10)
│   ├── Api/                        # Controlador REST, Program.cs, CORS, OpenAPI y seed SQLite
│   ├── Core/                       # Entidad FeatureFlag, DTOs, interfaces y FeatureFlagService
│   └── Infrastructure/             # AppDbContext (EF Core + SQLite) y FeatureFlagRepository
├── frontend/                       # Cliente SPA (React 19 + TypeScript + Vite + Tailwind)
│   └── src/
│       ├── components/             # Layout, FlagList, FlagFormModal
│       ├── context/                # FeatureFlagsContext (estado global y operaciones CRUD)
│       ├── pages/                  # FlagsPage (/), SimulatorPage (/simulator), DemoAppPage (/demo)
│       ├── services/               # featureFlagApi.ts (cliente HTTP REST)
│       └── types/                  # Contratos TypeScript de DTOs y motivos de evaluación
├── docs/                           # Documentación en Markdown y diagramas
│   ├── diagramas/                  # Fuentes .puml (Clases, Estados, CdU, Arquitectura, Actividad)
│   ├── imagenes/                   # Diagramas renderizados en formato vectorial (.svg)
│   ├── 01-introduccion-y-requisitos.md ... 06-despliegue-guia-demo-y-futuro.md
│   ├── memoria-completa.md         # Memoria unificada lista para exportar a PDF
│   └── README.md                   # Índice maestro de la documentación
└── README.md
```

---

## Contrato rápido de la API REST (`/api/featureflag`)

| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| `GET` | `/api/featureflag` | Lista todos los flags ordenados por fecha de creación |
| `GET` | `/api/featureflag/{key}` | Consulta un flag por clave única |
| `POST` | `/api/featureflag` | Crea un nuevo flag (`201 Created` / `409 Conflict`) |
| `PUT` | `/api/featureflag/{key}` | Actualiza descripción, porcentaje, *whitelist* y estado |
| `DELETE` | `/api/featureflag/{key}` | Elimina un flag (`204 No Content`) |
| `GET` | `/api/featureflag/{key}/evaluate?userId=...` | Evalúa el flag aplicando precedencia (*kill-switch* → *whitelist* → SHA-256) |

---

## Cómo ejecutar el proyecto

### 1. Levantar el Backend (.NET 10)

```powershell
dotnet run --project FeatureFlagsManager/Api/Api.csproj
```

La API quedará disponible en `http://localhost:5125` (base de endpoints: `/api/featureflag`).

> **Nota sobre los datos iniciales (Seed):** Al arrancar, si la base de datos `FeatureFlagsManager/Api/featureflags.db` está vacía, la API crea automáticamente 4 feature flags de demostración (`DARK_MODE`, `NEW_CHECKOUT_UI`, `BETA_AI_ASSISTANT`, `BLACK_FRIDAY_BANNER`). Si ya tenías registros previos de pruebas y quieres recargar los datos iniciales, borra los archivos `FeatureFlagsManager/Api/featureflags.db*` y vuelve a iniciar el backend.

### 2. Levantar el Frontend (React + TypeScript)

En otra terminal:

```powershell
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. Vite redirige automáticamente las llamadas `/api/*` hacia `http://localhost:5125`.

---

## Guión rápido de demostración (datos listos para copiar)

Al iniciar con los datos de ejemplo tendrás 4 flags preparados para mostrar todas las reglas del motor de evaluación:

| Flag (`Key`) | Estado | Rollout | Whitelist (`AllowedUsers`) | Qué demuestra |
| :--- | :---: | :---: | :--- | :--- |
| `DARK_MODE` | Activo | `50%` | `ana_dev`, `profe_demo` | Whitelist, rollout determinístico y cambio de tema claro/oscuro en la app demo |
| `NEW_CHECKOUT_UI` | Activo | `25%` | `qa_tester` | Rollout progresivo sin expulsar usuarios + checkout exprés en la app demo |
| `BETA_AI_ASSISTANT` | Activo | `0%` | `maria_beta`, `carlos_vip` | Acceso exclusivo por whitelist (`0%` para el resto) |
| `BLACK_FRIDAY_BANNER` | Desactivado | `100%` | `admin_01` | Kill-switch global (`Disabled` prevalece sobre 100% y whitelist) |

### Usuarios verificados para el Simulador (SHA-256 determinístico)

- **`DARK_MODE` (`50%`):**
  - `ana_dev` → **Habilitado** (`Whitelisted`, sin bucket)
  - `carlos_99` → **Habilitado** (`PercentageRollout`, **Bucket 42** `< 50%`)
  - `sofia_22` → **Deshabilitado** (`PercentageRollout`, **Bucket 69** `>= 50%`) — si editas el flag a **75%**, `sofia_22` pasa a Habilitado mientras `carlos_99` sigue en Bucket 42.
- **`NEW_CHECKOUT_UI` (`25%`):**
  - `qa_tester` → **Habilitado** (`Whitelisted`)
  - `elena_05` → **Deshabilitado** (`PercentageRollout`, **Bucket 30** `>= 25%`) — si subes el slider a **35%**, pasa a Habilitado.
  - `carlos_99` → **Deshabilitado** (`PercentageRollout`, **Bucket 86**) — demuestra que el mismo usuario obtiene un bucket distinto según el flag (`flagKey:userId`).
- **`BETA_AI_ASSISTANT` (`0%`):**
  - `maria_beta` → **Habilitado** (`Whitelisted`)
  - `carlos_99` → **Deshabilitado** (`PercentageRollout`, `0%`)
- **`BLACK_FRIDAY_BANNER` (Desactivado, `100%`):**
  - `admin_01` → **Deshabilitado** (`Disabled`) — al activar el switch rápido en el listado, pasa inmediatamente a **Habilitado** (`Whitelisted`) y aparece el banner promocional en la vista previa.
