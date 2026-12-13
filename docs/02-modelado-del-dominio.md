# 2. Modelado del Dominio

El modelado del dominio captura los conceptos esenciales, el ciclo de vida de la entidad central, los actores que interactúan con el sistema y el flujo de evaluación, manteniendo una separación estricta entre **estructura estática** (clases), **ciclo de vida** (estados), **capacidades del sistema** (casos de uso) y **flujo operativo** (actividad).

---

## 2.1 Glosario del dominio

| Término | Definición en el dominio de Feature Flags Manager |
| :--- | :--- |
| **Feature Flag** | Entidad de configuración que gobierna en tiempo real la disponibilidad de una funcionalidad sin redesplegar código. Posee clave única inmutable, descripción, porcentaje de despliegue (`0–100`), lista blanca e interruptor global. |
| **Kill-Switch (`habilitado`)** | Interruptor maestro booleano de un `FeatureFlag`. Cuando está en `false`, prevalece sobre cualquier otra regla e impide que ningún usuario acceda a la funcionalidad. |
| **Lista Blanca (*Whitelist*)** | Conjunto de usuarios (`AllowedUsers`) autorizados explícitamente a recibir la funcionalidad de un flag activo, con independencia de su porcentaje de despliegue. |
| **Despliegue Porcentual (*Rollout*)** | Porcentaje entero (`0–100%`) de la población general de usuarios que recibirá la funcionalidad cuando el flag esté activo y el usuario no esté en lista blanca. |
| **Bucket Determinístico** | Valor entero fijo en `[0, 99]` derivado del hash SHA-256 de `CLAVE_FLAG:usuario_minúsculas`. Permite decidir de forma consistente y reproducible si un usuario entra en el porcentaje configurado. |
| **Evaluación** | Acto cosificado de consultar un `FeatureFlag` para un `Usuario` concreto, produciendo un veredicto booleano, el motivo que lo resolvió, el porcentaje vigente y, si aplica, el *bucket* asignado. |
| **Aplicación Cliente** | Sistema consumidor externo que invoca el servicio REST de evaluación para adaptar sus funcionalidades en vivo (ilustrado en el proyecto por la tienda *NovaShop*). |

---

## 2.2 Reglas de negocio principales

1. **Unicidad e inmutabilidad de clave:** cada `FeatureFlag` tiene una clave única (`3–50` caracteres alfanuméricos, `-` o `_`), normalizada en mayúsculas, que no puede modificarse tras su creación.
2. **Precedencia estricta de evaluación:** toda evaluación sigue de forma excluyente el orden **1. Kill-switch (`DISABLED`) → 2. Lista blanca (`WHITELISTED`) → 3. Despliegue porcentual (`PERCENTAGE_ROLLOUT`)**.
3. **Conservación de configuración al desactivar:** apagar el *kill-switch* no borra el porcentaje de despliegue ni la lista blanca; al reactivar el flag, se recupera inmediatamente la configuración guardada.
4. **Monotonicidad del despliegue (*stickiness*):** un usuario habilitado por porcentaje (`bucket < P`) permanece habilitado si el porcentaje aumenta (`P' > P`).
5. **Independencia entre flags:** incluir la clave del flag en la semilla del hash (`KEY:userId`) evita que un mismo usuario pertenezca siempre al mismo percentil en todos los flags.

---

## 2.3 Diagrama de Clases (Modelo del Dominio)

Fuente PlantUML: [diagrama-clases.puml](diagramas/diagrama-clases.puml)

![Diagrama de Clases](imagenes/diagrama-clases.svg)

### Justificación y trazabilidad con la persistencia

- **`FeatureFlag` (entidad persistida en SQLite):** es el núcleo del dominio y la única tabla física en `featureflags.db` (`AppDbContext.FeatureFlags`). Su relación con `Usuario` se modela como una **agregación** (`o--`) para reflejar la *whitelist* sin dependencia existencial: eliminar un flag no destruye al usuario.
- **`AplicacionCliente` y `Funcionalidad` (conceptos del entorno cliente):** capturan la relación de **composición** (`*--`) entre una aplicación consumidora (como *NovaShop*) y las funcionalidades que integra (*Modo Oscuro*, *Banner Black Friday*, *Checkout Exprés*, *Nova AI*), gobernadas opcionalmente por `0..1` `FeatureFlag`.
- **`Usuario` (entidad conceptual no persistida como tabla independiente):** participa tanto en listas blancas como en toda evaluación mediante su `identificador` (`userId`).
- **`Evaluacion` y `MotivoEvaluacion` (acto operativo calculado al vuelo):** `Evaluacion` cosifica el resultado devuelto por `GET /api/featureflag/{key}/evaluate` (`EvaluateFlagResponseDTO`) con sus datos propios (`habilitado`, `bucket`, `porcentajeAplicado`, `motivo`), y `MotivoEvaluacion` tipifica de forma estática las tres reglas de precedencia (`DISABLED`, `WHITELISTED`, `PERCENTAGE_ROLLOUT`).
- **Separación frente a estados e infraestructura:** los estados del ciclo de vida de `FeatureFlag` no se representan como clases ni enumeraciones aquí (van al Diagrama de Estados), y tampoco se introducen clases de diseño técnico (`Controller`, `Service`, `Repository`, `DbContext`, DTOs) ni actores sin datos persistidos (`Administrador`).

---

## 2.4 Diagrama de Estados de `FeatureFlag`

Fuente PlantUML: [diagrama-estados-featureflag.puml](diagramas/diagrama-estados-featureflag.puml)

![Diagrama de Estados de FeatureFlag](imagenes/diagrama-estados-featureflag.svg)

### Descripción del ciclo de vida

El espacio de estados de todo `FeatureFlag` queda particionado de forma exhaustiva y mutuamente excluyente según `habilitado` (`IsEnabled`) y `porcentajeDespliegue` (`DeploymentPercentage`):

- **`Desactivado` (`IsEnabled = false`):** el *kill-switch* bloquea la funcionalidad para el 100% de los usuarios (motivo `DISABLED`), conservando su porcentaje y *whitelist* en base de datos. Ejemplo inicial: `BLACK_FRIDAY_BANNER`.
- **`Activo` (`IsEnabled = true`, estado compuesto):** al activarse, el flag opera en uno de tres subestados según su porcentaje:
  - **`SoloWhitelist` (`0%`):** solo los usuarios listados en `AllowedUsers` reciben acceso. Ejemplo inicial: `BETA_AI_ASSISTANT`.
  - **`DespliegueParcial` (`1–99%`):** acceso para *whitelist* más usuarios cuyo *bucket* SHA-256 sea inferior al porcentaje. Ejemplos iniciales: `NEW_CHECKOUT_UI` (`25%`) y `DARK_MODE` (`50%`).
  - **`DespliegueTotal` (`100%`):** toda la población queda habilitada (`bucket ∈ [0, 99] < 100`).
- **Transiciones globales:** desde cualquier subestado de `Activo`, el administrador puede accionar el *kill-switch* (`Activo → Desactivado`) o eliminar el flag (`→ [*]`).
- **Consultas sin transición:** la evaluación (`GET /{key}/evaluate`) es de solo lectura; depende del estado actual del flag, pero no provoca cambios de estado.

---

## 2.5 Diagrama de Actores y Casos de Uso

Fuente PlantUML: [diagrama-casos-uso.puml](diagramas/diagrama-casos-uso.puml)

![Diagrama de Actores y Casos de Uso](imagenes/diagrama-casos-uso.svg)

### Actores identificados

- **`Administrador`:** actor humano principal que opera la aplicación SPA para administrar el catálogo de flags (`/`), simular evaluaciones individuales (`/simulator`) y verificar el impacto visual en la aplicación de demostración (`/demo`).
- **`Aplicación Cliente`:** actor externo de sistema (microservicios, aplicaciones web o móviles, ejemplificado por *NovaShop*) que consume el servicio REST para evaluar flags en tiempo real (`GET /api/featureflag/{key}/evaluate`).

### Resumen de casos de uso y relaciones UML

- **Gestión de Feature Flags:** `Listar y sincronizar feature flags`, `Buscar feature flags` (`«extend»` opcional sobre el listado), `Consultar detalle de feature flag`, `Crear feature flag`, `Editar feature flag`, `Activar o desactivar feature flag` y `Eliminar feature flag`.
- **Simulación y Evaluación:** `Simular evaluación de usuario` y `Probar impacto en App Demo` incluyen incondicionalmente (`«include»`) el caso de uso central `Evaluar feature flag`, compartido con el actor `Aplicación Cliente`.

---

## 2.6 Diagrama de Actividad — Motor de Evaluación Determinística

Fuente PlantUML: [diagrama-actividad-evaluacion.puml](diagramas/diagrama-actividad-evaluacion.puml)

![Diagrama de Actividad de Evaluación](imagenes/diagrama-actividad-evaluacion.svg)

El flujo con calles (*swimlanes*) muestra la interacción distribuida entre el cliente consumidor, la API REST y la lógica de negocio con SQLite, cubriendo tanto las validaciones de error (`400 Bad Request` si falta `userId`, `404 Not Found` si no existe el flag) como la resolución en cascada de las tres reglas de evaluación.
