# Feature Flags Manager

Servicio de gestión y evaluación determinística de **Feature Flags** (estilo *Mini LaunchDarkly*) compuesto por:

- **Backend (`FeatureFlagsManager/`)**: API REST en **.NET 10**, arquitectura en 3 capas (`Core`, `Infrastructure`, `Api`) y persistencia en **SQLite** con Entity Framework Core.
- **Frontend (`frontend/`)**: Panel de control en **React + TypeScript + Vite + Tailwind CSS**, con listado de flags, formulario crear/editar, simulador de evaluación en vivo y vista previa interactiva (*App de ejemplo*).

---

## Cómo ejecutar el proyecto

### 1. Levantar el Backend (.NET)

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

- **`DARK_MODE` (50%)**:
  - `ana_dev` → **Habilitado** (`Whitelisted`, sin bucket)
  - `carlos_99` → **Habilitado** (`PercentageRollout`, **Bucket 42** < 50%)
  - `sofia_22` → **Deshabilitado** (`PercentageRollout`, **Bucket 69** >= 50%) — si editas el flag a **75%**, `sofia_22` pasa a Habilitado mientras `carlos_99` sigue en Bucket 42.
- **`NEW_CHECKOUT_UI` (25%)**:
  - `qa_tester` → **Habilitado** (`Whitelisted`)
  - `elena_05` → **Deshabilitado** (`PercentageRollout`, **Bucket 30** >= 25%) — si subes el slider a **35%**, pasa a Habilitado.
  - `carlos_99` → **Deshabilitado** (`PercentageRollout`, **Bucket 86**) — demuestra que el mismo usuario obtiene un bucket distinto según el flag (`flagKey:userId`).
- **`BETA_AI_ASSISTANT` (0%)**:
  - `maria_beta` → **Habilitado** (`Whitelisted`)
  - `carlos_99` → **Deshabilitado** (`PercentageRollout`, 0%)
- **`BLACK_FRIDAY_BANNER` (Desactivado, 100%)**:
  - `admin_01` → **Deshabilitado** (`Disabled`) — al activar el switch rápido en el listado, pasa inmediatamente a **Habilitado** (`Whitelisted`) y aparece el banner promocional en la vista previa.
