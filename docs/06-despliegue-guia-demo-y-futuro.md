# 6. Despliegue Local, Guía de Demostración y Trabajo Futuro

## 6.1 Despliegue local paso a paso

### Requisitos previos
- **.NET 10 SDK** (para compilar y ejecutar `FeatureFlagsManager/Api`).
- **Node.js (v18+)** y **npm** (para ejecutar el cliente React/Vite en `frontend/`).

### 1. Arrancar el servidor REST (.NET 10)

Desde la raíz del repositorio:

```powershell
dotnet run --project FeatureFlagsManager/Api/Api.csproj
```

- La API escucha en `http://localhost:5125` (ruta base: `/api/featureflag`).
- En el primer arranque crea automáticamente `FeatureFlagsManager/Api/featureflags.db` y carga los 4 flags de demostración.
- Para restablecer los datos iniciales antes de una presentación, basta con detener el backend, borrar `FeatureFlagsManager/Api/featureflags.db*` y volver a ejecutar `dotnet run`.

### 2. Arrancar la interfaz cliente (React + TypeScript)

En una segunda terminal:

```powershell
cd frontend
npm install
npm run dev
```

- La SPA queda accesible en `http://localhost:5173`.
- Vite redirige automáticamente cualquier petición `/api/*` hacia `http://localhost:5125`, evitando problemas de origen cruzado en local.

---

## 6.2 Guión de demostración práctica (presentación de 10 minutos)

Esta secuencia permite demostrar en vivo todos los requisitos de la asignatura en unos 5–6 minutos (dejando 4 minutos para introducción y arquitectura):

1. **Panel de gestión (`/`):** mostrar la conexión activa con la API REST, los KPIs y los 4 flags precargados desde SQLite (`DARK_MODE`, `NEW_CHECKOUT_UI`, `BETA_AI_ASSISTANT`, `BLACK_FRIDAY_BANNER`). Probar el buscador en vivo.
2. **Precedencia y determinismo en el Simulador (`/simulator`):**
   - **`DARK_MODE` (`50%`):**
     - `ana_dev` → **Habilitado** (`Whitelisted`, sin *bucket*).
     - `carlos_99` → **Habilitado** (`PercentageRollout`, **Bucket 42** `< 50%`).
     - `sofia_22` → **Deshabilitado** (`PercentageRollout`, **Bucket 69** `≥ 50%`).
   - **Demostración de *stickiness*:** volver a `/`, editar `DARK_MODE` a **`75%`**, regresar a `/simulator` y reevaluar: `sofia_22` pasa a **Habilitado** (Bucket 69 `< 75%`) mientras `carlos_99` conserva intacto su **Bucket 42**.
   - **Independencia entre flags:** evaluar `carlos_99` en **`NEW_CHECKOUT_UI` (`25%`)** → obtiene **Bucket 86** (`Deshabilitado`), probando que el hash `flagKey:userId` asigna percentiles distintos por flag.
   - **Solo *whitelist*:** en **`BETA_AI_ASSISTANT` (`0%`)**, `maria_beta` entra (`Whitelisted`) y `carlos_99` queda fuera (`PercentageRollout`).
3. **Kill-switch e impacto inmediato en App Demo (`/demo` — *NovaShop*):**
   - Seleccionar la sesión `admin_01`: comprobar que el banner promocional **no aparece** aunque `BLACK_FRIDAY_BANNER` esté al `100%` y contenga a `admin_01` en su *whitelist* (porque `IsEnabled = false` prevalece).
   - Volver a `/`, activar el interruptor rápido (*toggle*) de `BLACK_FRIDAY_BANNER` y regresar a `/demo`: las 4 evaluaciones concurrentes (`Promise.all`) reflejan el cambio al instante mostrando el banner Black Friday, el 30% de descuento y el cupón `BLACK50`.
   - Alternar entre `ana_dev`, `carlos_99` y `sofia_22` en las sesiones rápidas (o escribir manualmente `maria_beta` para ver *Nova AI* y `qa_tester` para el *Checkout Exprés 1-Click*) para mostrar la personalización dinámica por usuario sin redesplegar.
4. **Ciclo CRUD completo y tarjeta dinámica en *NovaShop*:** crear un nuevo flag personalizado desde *Nuevo Flag* (mostrar normalización automática de clave y validación de duplicados `409`), abrir `/demo` para comprobar que *NovaShop* lo evalúa automáticamente en paralelo y muestra su **tarjeta dinámica** para los usuarios habilitados, y finalmente eliminarlo con la confirmación inline.

---

## 6.3 Limitaciones conocidas, decisiones de diseño y trabajo futuro

| Área | Situación actual / Decisión de diseño | Evolución propuesta (Trabajo futuro) |
| :--- | :--- | :--- |
| **Propagación de `CancellationToken`** | Toda la cadena de servidor opera con `async`/`await` y EF Core Async (`ToListAsync`, `FirstOrDefaultAsync`, `AddAsync`, `SaveChangesAsync`), pero aún no propaga `CancellationToken` desde el controlador hasta el repositorio. | Propagar `CancellationToken` desde ASP.NET Core hasta Entity Framework Core para cancelar consultas en curso si el cliente desconecta prematuramente. |
| **Concurrencia avanzada y escalado horizontal** | El acceso concurrente sobre `featureflags.db` se gestiona mediante contextos `Scoped`, índice único en `Key` y bloqueos transaccionales nativos de SQLite en un único nodo. | Activar SQLite en modo `WAL` (*Write-Ahead Logging*), incorporar concurrencia optimista (`RowVersion` / `ETag`) o exclusión mutua explícita (`SemaphoreSlim`) para escrituras de alta contención, y migrar a un motor cliente-servidor (PostgreSQL / SQL Server) en despliegues multi-instancia. |
| **Autenticación y roles** | El panel administrativo y la API REST están abiertos en entorno local para agilizar la demostración y la integración con clientes. | Separar el acceso de administración (JWT con roles) del acceso de consumo de aplicaciones cliente (API Keys por entorno o aplicación). |
| **Caché y latencia de evaluación** | Cada petición a `/evaluate` consulta directamente SQLite. | Incorporar caché distribuida (ej. Redis) o `IMemoryCache` con invalidación al ejecutar `POST`/`PUT`/`DELETE` para reducir latencia en escenarios de alto tráfico. |
| **Multi-entorno y auditoría** | El modelo soporta un catálogo único sin historial de cambios. | Ampliar el dominio con entornos (`Development`, `Staging`, `Production`), proyectos y registro de auditoría (*audit log*) de modificaciones sobre los flags. |
