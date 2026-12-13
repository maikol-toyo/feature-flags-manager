# 3. Arquitectura del Sistema (SOA / REST)

## 3.1 Visión general de la arquitectura distribuida

**Feature Flags Manager** adopta una arquitectura distribuida cliente-servidor orientada a servicios (**SOA / REST**) compuesta por tres capas claramente desacopladas:

1. **Capa de Presentación (Cliente SPA):** aplicación web en **React 19 + TypeScript + Vite** servida en `http://localhost:5173`. Encapsula el estado global en `FeatureFlagsContext` y todas las llamadas HTTP en `featureFlagApi.ts`. En desarrollo, Vite actúa como proxy inverso redirigiendo `/api/*` hacia `http://localhost:5125`.
2. **Capa de Servicios (Servidor REST .NET 10):** aplicación **ASP.NET Core** ejecutándose en `http://localhost:5125` (y `https://localhost:7147` en perfil HTTPS), estructurada internamente en tres proyectos independientes:
   - **`Api`**: controlador REST asíncrono (`FeatureFlagController`), pipeline HTTP, CORS (`AllowFrontend`), OpenAPI (`MapOpenApi`) e inicialización de datos (`SeedDemoFlags`).
   - **`Core`**: entidad de dominio (`FeatureFlag`), DTOs inmutables (`record`) con validaciones `DataAnnotations`, interfaces asíncronas (`IFeatureFlagService`, `IFeatureFlagRepository`) y servicio de negocio/evaluación (`FeatureFlagService`).
   - **`Infrastructure`**: contexto de Entity Framework Core (`AppDbContext`) y repositorio asíncrono (`FeatureFlagRepository` con `ToListAsync`, `FirstOrDefaultAsync`, `AddAsync` y `SaveChangesAsync`).
3. **Capa de Persistencia:** base de datos relacional embebida **SQLite** (`FeatureFlagsManager/Api/featureflags.db`), recurso compartido único donde se persiste la tabla `FeatureFlags`.

---

## 3.2 Diagrama Esquemático de la Arquitectura

Fuente PlantUML: [diagrama-arquitectura.puml](diagramas/diagrama-arquitectura.puml)

![Diagrama Esquemático de Arquitectura](imagenes/diagrama-arquitectura.svg)

---

## 3.3 Contrato de la API REST (`/api/featureflag`)

Todos los endpoints intercambian payloads en formato **JSON** (`Content-Type: application/json`):

| Método | Ruta | Parámetros / Cuerpo | Respuestas HTTP | Descripción |
| :---: | :--- | :--- | :--- | :--- |
| `GET` | `/api/featureflag` | — | `200 OK` | Devuelve todos los flags ordenados por `CreatedAt` ascendente. |
| `GET` | `/api/featureflag/{key}` | `key` (ruta) | `200 OK`, `404 Not Found` | Devuelve un flag por su clave (normalizada a mayúsculas). |
| `POST` | `/api/featureflag` | `CreateFeatureFlagDTO` (JSON) | `201 Created`, `400 Bad Request`, `409 Conflict` | Crea un nuevo flag. Incluye cabecera `Location` apuntando a `GET /{key}`. |
| `PUT` | `/api/featureflag/{key}` | `key` (ruta), `UpdateFeatureFlagDTO` (JSON) | `200 OK`, `400 Bad Request`, `404 Not Found` | Actualiza descripción, porcentaje, *whitelist* y estado; la clave no cambia. |
| `DELETE` | `/api/featureflag/{key}` | `key` (ruta) | `204 No Content`, `404 Not Found` | Elimina definitivamente el flag indicado. |
| `GET` | `/api/featureflag/{key}/evaluate` | `key` (ruta), `userId` (query obligatoria) | `200 OK`, `400 Bad Request`, `404 Not Found` | Evalúa el flag para `userId` y devuelve veredicto, motivo, *bucket* y porcentaje. |

### Ejemplo de petición y respuesta de evaluación

**Solicitud:**
```http
GET /api/featureflag/DARK_MODE/evaluate?userId=carlos_99 HTTP/1.1
Accept: application/json
```

**Respuesta (`200 OK`):**
```json
{
  "key": "DARK_MODE",
  "userId": "carlos_99",
  "isEnabled": true,
  "reason": "PercentageRollout",
  "bucket": 42,
  "deploymentPercentage": 50
}
```

---

## 3.4 Algoritmo de evaluación determinística (SHA-256)

El método asíncrono `FeatureFlagService.Evaluate(string key, string userId)` implementa la evaluación en tres fases excluyentes:

1. **Comprobación de *kill-switch*:** si `!flag.IsEnabled`, retorna inmediatamente `IsEnabled = false`, `Reason = "Disabled"`, `Bucket = null`.
2. **Comprobación de *whitelist*:** si `AllowedUsers` contiene `userId.Trim()` (comparación `StringComparison.OrdinalIgnoreCase`), retorna `IsEnabled = true`, `Reason = "Whitelisted"`, `Bucket = null`.
3. **Cálculo de *bucket* determinístico (`ComputeBucket`):**
   - Construye la cadena semilla: `"{KEY_EN_MAYÚSCULAS}:{userId_en_minúsculas}"`.
   - Calcula su resumen criptográfico mediante `SHA256.HashData(Encoding.UTF8.GetBytes(input))`.
   - Convierte los 4 primeros bytes en un entero sin signo de 32 bits (`BitConverter.ToUInt32(hashBytes, 0)`).
   - Aplica módulo 100 (`hashNumber % 100`) obteniendo un `bucket` determinístico en el rango `[0, 99]`.
   - Habilita la funcionalidad si `bucket < flag.DeploymentPercentage`, devolviendo `Reason = "PercentageRollout"`.

Esta formulación garantiza distribución uniforme, ausencia de estado en servidor, permanencia de usuarios al ampliar el despliegue y descorrelación entre distintos flags para un mismo usuario.
