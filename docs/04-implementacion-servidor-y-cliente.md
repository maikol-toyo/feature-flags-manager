# 4. Implementación del Servidor y del Cliente

## 4.1 Implementación del Servidor (.NET 10)

La solución `FeatureFlagsManager/FeatureFlagsManager.slnx` se divide en tres proyectos con dependencias estrictamente unidireccionales (`Api → Core`, `Api → Infrastructure`, `Infrastructure → Core`):

- **`Core` (`Core.csproj`):**
  - `Models/FeatureFlag.cs`: entidad principal del dominio.
  - `DTOs/`: `CreateFeatureFlagDTO`, `UpdateFeatureFlagDTO`, `FeatureFlagResponseDTO`, `EvaluateFlagResponseDTO` (definidos como `record` inmutables con atributos de validación `[Required]`, `[RegularExpression]`, `[StringLength]` y `[Range(0, 100)]`).
  - `Interfaces/`: contratos asíncronos (`Task<...>`) `IFeatureFlagService` e `IFeatureFlagRepository`.
  - `Services/FeatureFlagService.cs`: normalización de claves y usuarios, mapeo a DTOs y motor de evaluación determinística (`async`/`await`).
- **`Infrastructure` (`Infrastructure.csproj`):**
  - `Data/AppDbContext.cs`: configuración del modelo relacional con Fluent API (`HasKey`, `HasMaxLength`, índice único en `Key`).
  - `Repositories/FeatureFlagRepository.cs`: operaciones CRUD asíncronas sobre `DbSet<FeatureFlag>` mediante `ToListAsync`, `FirstOrDefaultAsync`, `AddAsync` y `SaveChangesAsync`.
- **`Api` (`Api.csproj`):**
  - `Program.cs`: registro de servicios en el contenedor de inyección de dependencias (`AddDbContext`, `AddScoped<IFeatureFlagRepository, FeatureFlagRepository>`, `AddScoped<IFeatureFlagService, FeatureFlagService>`), resolución robusta de la ruta relativa de `featureflags.db` respecto a `ContentRootPath`, configuración de CORS (`AllowFrontend`), OpenAPI y *seeding* inicial.
  - `Controllers/FeatureFlagController.cs`: exposición asíncrona (`async Task<ActionResult<...>>`) de los 6 endpoints REST bajo `api/[controller]`.

### Paquetes NuGet utilizados

| Proyecto | Paquete NuGet | Versión | Uso en el proyecto |
| :--- | :--- | :---: | :--- |
| `Api` | `Microsoft.AspNetCore.OpenApi` | `10.0.15` | Generación automática del documento OpenAPI en entorno de desarrollo. |
| `Infrastructure` | `Microsoft.EntityFrameworkCore.Sqlite` | `10.0.16` | Proveedor ORM de Entity Framework Core para persistencia sobre SQLite. |

---

## 4.2 Descripción de la Base de Datos (SQLite)

Al arrancar la aplicación, `Program.cs` crea un ámbito de servicios, ejecuta `db.Database.EnsureCreated()` sobre `FeatureFlagsManager/Api/featureflags.db` y llama a `SeedDemoFlags(db)`.

### Diccionario de datos — Tabla `FeatureFlags`

| Columna | Tipo C# | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `Id` | `Guid` | `PRIMARY KEY` | Identificador interno único generado automáticamente (`Guid.NewGuid()`). No se expone en los DTOs REST. |
| `Key` | `string` | `NOT NULL`, `UNIQUE`, máx. 50 | Clave identificadora pública del flag, normalizada a mayúsculas (`^[a-zA-Z0-9_-]{3,50}$`). |
| `Description` | `string` | Máx. 200 | Descripción funcional del propósito del flag. |
| `DeploymentPercentage` | `int` | Rango `0..100` | Umbral porcentual utilizado en el cálculo de despliegue determinístico. |
| `AllowedUsers` | `List<string>` | Colección serializada por EF Core | Lista blanca de identificadores de usuario con acceso garantizado cuando el flag está activo. |
| `IsEnabled` | `bool` | Por defecto `true` | Interruptor maestro global (*kill-switch*). |
| `CreatedAt` | `DateTime` | UTC (`DateTime.UtcNow`) | Fecha y hora de creación utilizada para ordenar el listado. |

### Datos semilla iniciales (`SeedDemoFlags`)

Si la tabla `FeatureFlags` está vacía al arrancar el servidor, se insertan automáticamente 4 flags diseñados para demostrar todas las reglas del sistema:

| Clave (`Key`) | Activo | Rollout | Lista blanca (`AllowedUsers`) | Escenario que demuestra |
| :--- | :---: | :---: | :--- | :--- |
| `DARK_MODE` | Sí | `50%` | `ana_dev`, `profe_demo` | *Whitelist*, rollout determinístico y cambio de tema en *NovaShop*. |
| `NEW_CHECKOUT_UI` | Sí | `25%` | `qa_tester` | Rollout progresivo sin expulsar usuarios + checkout exprés 1-Click. |
| `BETA_AI_ASSISTANT` | Sí | `0%` | `maria_beta`, `carlos_vip` | Acceso exclusivo por lista blanca (`0%` para el resto). |
| `BLACK_FRIDAY_BANNER` | No | `100%` | `admin_01` | *Kill-switch* global (`Disabled` prevalece sobre 100% y *whitelist*). |

---

## 4.3 Implementación del Cliente SPA (React + TypeScript)

El cliente (`frontend/`) está desarrollado como una SPA modular desacoplada del backend.

### Dependencias principales (`package.json`)

| Paquete | Versión | Rol en el cliente |
| :--- | :---: | :--- |
| `react` / `react-dom` | `^19.1.0` | Construcción declarativa de componentes e interfaz reactiva. |
| `react-router-dom` | `^7.18.7` | Enrutamiento cliente entre `/`, `/simulator` y `/demo`. |
| `typescript` | `~5.8.3` | Tipado estático de DTOs, estado y props (`src/types/featureFlag.ts`). |
| `vite` | `^6.3.5` | Servidor de desarrollo (`:5173`), proxy `/api` → `:5125` y empaquetado. |
| `tailwindcss` / `@tailwindcss/vite` | `^4.1.7` | Sistema de estilos utilitario moderno y responsivo. |
| `lucide-react` | `^0.511.0` | Iconografía coherente en panel, simulador y tienda demo. |

### Comunicación HTTP y gestión de estado

- **`src/services/featureFlagApi.ts`:** centraliza todas las llamadas REST con `fetch`, normaliza mensajes de error HTTP (incluyendo errores de validación `DataAnnotations` de ASP.NET Core y `409 Conflict`) en una clase tipada `ApiError`, y soporta configuración por variable de entorno (`VITE_API_BASE_URL`) o proxy relativo `/api/featureflag`.
- **`src/context/FeatureFlagsContext.tsx`:** mantiene el estado global compartido entre vistas (`flags`, `loading`, `apiOnline`, `loadError`, `togglingKey`, `deletingKey`, notificaciones `toast`) y expone operaciones asíncronas (`refreshFlags`, `createFlag`, `updateFlag`, `toggleFlag`, `deleteFlag`).

### Pantallas y flujo de usuario

1. **Marco de navegación (`Layout.tsx`):** cabecera fija con indicador de conectividad en vivo (*Servicio activo* / *Sin conexión*), pestañas hacia las tres vistas con contador de flags, botón de sincronización manual y sistema de notificaciones emergentes (*toast*).
2. **Gestión de Feature Flags (`/` — `FlagsPage.tsx`, `FlagList.tsx`, `FlagFormModal.tsx`):**
   - Tarjetas KPI (Total, Activos, Desactivados, Rollout promedio).
   - Buscador instantáneo por clave, descripción o usuario en *whitelist*.
   - Listado interactivo con barra visual de porcentaje, etiquetas de usuarios permitidos, interruptor rápido (*kill-switch*), confirmación inline de eliminación y acceso directo al simulador.
   - Modal unificado de creación/edición con validación local y servidor, deslizador `0–100%` y previsualización de chips de *whitelist*.
3. **Simulador de Evaluación (`/simulator` — `SimulatorPage.tsx`):**
   - Permite elegir cualquier flag e introducir cualquier `userId` (o pulsar los 3 usuarios predefinidos rápidos `ana_dev`, `carlos_99` y `sofia_22`, con pistas dinámicas de estado/*whitelist*/*bucket*), ejecutando `GET /{key}/evaluate?userId=...`.
   - Presenta tarjeta de veredicto (`Habilitado` / `Deshabilitado`), insignia del motivo (`Disabled`, `Whitelisted`, `PercentageRollout`), barra gráfica `0–99` con la posición exacta del *bucket* frente al umbral porcentual y enlace directo para abrir la App Demo con ese mismo usuario.
4. **App Cliente de Demostración — *NovaShop* (`/demo` — `DemoAppPage.tsx`):**
   - Simula una tienda de tecnología externa con barra superior de cambio de sesión de usuario (`activeUser` y sesiones rápidas `ana_dev`, `carlos_99`, `sofia_22`).
   - Evalúa de forma concurrente con `Promise.all` **todos los flags registrados** en el sistema: los 4 flags conocidos (`DARK_MODE`, `BLACK_FRIDAY_BANNER`, `NEW_CHECKOUT_UI`, `BETA_AI_ASSISTANT`) transforman la interfaz en vivo (tema claro/oscuro, campaña Black Friday con -30% directo y cupón `BLACK50` de -15%, checkout clásico de 3 pasos vs. *Express 1-Click*, y chat asistente *Nova AI*), mientras que cualquier **flag personalizado habilitado** para el usuario se renderiza automáticamente como una tarjeta destacada en la cabecera de la tienda mostrando su clave y descripción.
