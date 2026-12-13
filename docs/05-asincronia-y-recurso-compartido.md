# 5. Programación Asíncrona y Gestión del Recurso Compartido

## 5.1 Programación asíncrona de principio a fin (Servidor .NET 10)

Todas las operaciones de entrada/salida y acceso a datos del backend están implementadas de forma **asíncrona de extremo a extremo** (`async` / `await` y `Task<T>`) a través de las tres capas del servidor, evitando bloquear hilos del *thread pool* de ASP.NET Core durante las operaciones sobre SQLite:

- **Capa `Api` (`FeatureFlagController.cs`):** los 6 endpoints REST (`GetAll`, `Get`, `Create`, `Update`, `Delete`, `Evaluate`) se declaran como métodos `async Task<ActionResult<...>>` / `async Task<IActionResult>` y esperan de forma no bloqueante las llamadas al servicio.
- **Capa `Core` (`IFeatureFlagService.cs`, `FeatureFlagService.cs`):** la totalidad de la lógica de negocio y el motor de evaluación determinística devuelven `Task<T>`, encadenando llamadas `await` hacia `IFeatureFlagRepository`.
- **Capa `Infrastructure` (`IFeatureFlagRepository.cs`, `FeatureFlagRepository.cs`):** todas las consultas y escrituras emplean las primitivas asíncronas de Entity Framework Core:
  - Lecturas asíncronas: `ToListAsync()` (listado completo) y `FirstOrDefaultAsync(...)` (búsqueda por clave normalizada).
  - Escrituras asíncronas: `AddAsync(model)` y `SaveChangesAsync()` (altas, actualizaciones y eliminaciones).

Este diseño permite que el servidor Kestrel atienda simultáneamente múltiples peticiones concurrentes (como ráfagas de evaluaciones desde aplicaciones cliente o ediciones desde el panel) liberando los hilos mientras espera a la E/S de SQLite.

---

## 5.2 Programación asíncrona y evaluación concurrente en el Cliente (SPA)

En el cliente web (`frontend/`), la comunicación distribuida complementa la asincronía del servidor mediante Promesas y ejecución en paralelo:

- **Cliente HTTP basado en Promesas (`featureFlagApi.ts`):** todas las operaciones de red (`getAll`, `getByKey`, `create`, `update`, `remove`, `evaluate`) utilizan `async`/`await` sobre la API `fetch`, gestionando de forma asíncrona tanto la lectura de cuerpos JSON como el parseo de respuestas de error HTTP.
- **Control de estado en operaciones concurrentes (`FeatureFlagsContext.tsx`):** las acciones CRUD mantienen banderas de estado (`loading`, `togglingKey`, `deletingKey`) y bloques `try / catch / finally` para evitar dobles envíos mientras hay peticiones en vuelo y reflejar fallos de conectividad sin congelar la aplicación.
- **Evaluación concurrente en paralelo (`DemoAppPage.tsx`):** al cargar *NovaShop* o cambiar de sesión de usuario, el método `evaluateStoreFlags` dispara simultáneamente y en paralelo una evaluación HTTP por cada flag registrado en el catálogo mediante `Promise.all(...)`:

```ts
const entries = await Promise.all(
  flags.map(async (flag) => {
    try {
      const res = await featureFlagApi.evaluate(flag.key, cleaned);
      return [flag.key, res.isEnabled] as const;
    } catch {
      return [flag.key, false] as const;
    }
  }),
);
```

En lugar de esperar secuencialmente peticiones encadenadas, la aplicación cliente emite todas las consultas en paralelo contra los endpoints asíncronos del servidor .NET, aplica degradación segura (`false`) ante cualquier fallo individual y actualiza de forma atómica tanto las 4 funcionalidades integradas como las tarjetas dinámicas de flags personalizados.

---

## 5.3 Gestión del recurso compartido (`featureflags.db`)

El recurso compartido central del sistema distribuido es la base de datos **SQLite** (`FeatureFlagsManager/Api/featureflags.db`), accedida de forma concurrente por el panel administrativo (lecturas y escrituras CRUD), el simulador y las aplicaciones cliente (múltiples evaluaciones paralelas vía `Promise.all`).

La consistencia y el acceso seguro sobre este recurso compartido se sustentan en tres mecanismos:

1. **Aislamiento de contexto por petición (`Scoped`):** `AppDbContext`, `FeatureFlagRepository` y `FeatureFlagService` se registran con ciclo de vida `Scoped` en ASP.NET Core (`Program.cs`). Cada petición HTTP concurrente recibe su propia instancia independiente de `AppDbContext`, evitando condiciones de carrera por compartir contextos no *thread-safe*.
2. **Integridad de unicidad a nivel de esquema:** `AppDbContext.OnModelCreating` establece un índice único (`HasIndex(f => f.Key).IsUnique()`) sobre la columna `Key`, reforzando la validación previa de `FeatureFlagService.Create` ante altas concurrentes con la misma clave.
3. **Transaccionalidad ACID nativa de SQLite y EF Core:** cada `await _context.SaveChangesAsync()` encapsula la escritura en una transacción atómica de SQLite, cuyo motor gestiona internamente los bloqueos de acceso al fichero compartido para garantizar consistencia entre lectores y escritores concurrentes.
