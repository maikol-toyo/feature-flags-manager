# 1. Introducción, Objetivos y Especificación de Requisitos

## 1.1 Introducción y objetivos del proyecto

**Feature Flags Manager** es una aplicación distribuida orientada a servicios (SOA/REST) diseñada para la **gestión centralizada y evaluación determinística de indicadores de funcionalidad (*Feature Flags*)**, inspirada en plataformas como *LaunchDarkly*.

El objetivo del sistema es desacoplar el despliegue técnico del código de la activación funcional en producción: permite a un administrador activar o desactivar características al instante (*kill-switch*), habilitar accesos exclusivos mediante listas blancas (*whitelist*) y realizar despliegues progresivos por porcentaje de usuarios (*percentage rollout*) garantizando consistencia mediante *hashing* determinístico SHA-256.

El proyecto satisface cada uno de los requisitos establecidos en la asignatura **Sistemas Distribuidos**:

| Requisito de la asignatura | Implementación en Feature Flags Manager |
| :--- | :--- |
| **Servidor en tecnología .NET (REST)** | API REST desarrollada en **.NET 10** (`ASP.NET Core`) organizada en arquitectura de 3 capas (`Api`, `Core`, `Infrastructure`), con **Entity Framework Core 10** y **SQLite**. |
| **Requisitos funcionales y diagrama esquemático** | Especificación formal de requisitos (`RF-01` a `RF-08`), modelado UML completo y diagrama esquemático de arquitectura distribuida SOA/REST. |
| **Interfaz de usuario desacoplada** | Aplicación web SPA desarrollada con **React 19, TypeScript, Vite y Tailwind CSS 4**, con panel de gestión, simulador de evaluación y tienda cliente de demostración (*NovaShop*). |
| **Comunicación SOA (REST)** | Intercambio sin estado (*stateless*) mediante HTTP/JSON sobre `/api/featureflag`, con soporte CORS y especificación OpenAPI en desarrollo. |
| **Programación asíncrona y recurso compartido** | Programación asíncrona de principio a fin (`async`/`await` en controlador, servicio y repositorio con Entity Framework Core Async en el servidor, y `fetch` asíncrono con `Promise.all` en el cliente) operando sobre un recurso compartido persistente: la base de datos SQLite (`featureflags.db`). |

---

## 1.2 Requisitos Funcionales

Cada requisito funcional queda trazado directamente con sus endpoints REST y componentes de interfaz:

| ID | Requisito Funcional | Descripción detallada | Trazabilidad REST / UI |
| :---: | :--- | :--- | :--- |
| **RF-01** | **Listado y sincronización de feature flags** | Consultar todos los feature flags ordenados cronológicamente por fecha de creación (`CreatedAt`), calcular métricas resumen (total, activos, desactivados y rollout promedio) y permitir recarga manual desde la barra superior. | `GET /api/featureflag`<br>`FlagsPage.tsx`, `Layout.tsx` |
| **RF-02** | **Búsqueda y filtrado en vivo** | Filtrar el listado de flags en tiempo real por coincidencia parcial en la clave (`Key`), la descripción (`Description`) o cualquier usuario incluido en su lista blanca (`AllowedUsers`). | Filtro en cliente<br>`FlagList.tsx` |
| **RF-03** | **Consulta individual de feature flag** | Obtener la configuración completa de un feature flag concreto a partir de su clave única (insensible a mayúsculas/minúsculas y espacios laterales), devolviendo `404 Not Found` si no existe. | `GET /api/featureflag/{key}`<br>`FeatureFlagController.cs` |
| **RF-04** | **Creación de feature flag** | Dar de alta un nuevo flag validando clave obligatoria única (`3–50` caracteres `[a-zA-Z0-9_-]`, normalizada a mayúsculas), descripción (`≤ 200` caracteres), porcentaje (`0–100`), lista blanca normalizada sin duplicados y estado inicial. Devuelve `409 Conflict` ante clave duplicada. | `POST /api/featureflag`<br>`FlagFormModal.tsx` |
| **RF-05** | **Edición de configuración de flag** | Actualizar descripción, porcentaje de despliegue (`0–100%`), usuarios en lista blanca y estado global manteniendo la clave inmutable tras la creación. | `PUT /api/featureflag/{key}`<br>`FlagFormModal.tsx` |
| **RF-06** | **Activación / desactivación rápida (*kill-switch*)** | Alternar en un solo clic el interruptor global (`IsEnabled`) de un flag desde el listado principal para apagar o reactivar una funcionalidad inmediatamente sin perder su porcentaje ni su lista blanca. | `PUT /api/featureflag/{key}`<br>`FlagList.tsx` (`toggleFlag`) |
| **RF-07** | **Eliminación de feature flag** | Eliminar definitivamente un flag de la base de datos previa confirmación en la interfaz, devolviendo `204 No Content` si tuvo éxito o `404 Not Found` si no existía. | `DELETE /api/featureflag/{key}`<br>`FlagList.tsx` |
| **RF-08** | **Evaluación determinística y demostración en vivo** | Evaluar si un flag está habilitado para un `userId` aplicando precedencia estricta (*kill-switch* → *whitelist* → *bucket* SHA-256 `< DeploymentPercentage`). Se consume desde el Simulador (`/simulator`), desde la tienda *NovaShop* (`/demo`, evaluando en paralelo todos los flags registrados —incluyendo tarjetas dinámicas para flags personalizados—) y por cualquier aplicación cliente externa. | `GET /api/featureflag/{key}/evaluate?userId=...`<br>`SimulatorPage.tsx`, `DemoAppPage.tsx` |

---

## 1.3 Requisitos No Funcionales

- **Arquitectura sin estado (*stateless*):** el servidor REST no mantiene estado de sesión en memoria; cada petición contiene toda la información necesaria para resolverse.
- **Determinismo e idempotencia en la evaluación:** para una misma configuración de flag y un mismo `(key, userId)`, el cálculo SHA-256 produce siempre el mismo *bucket* en `[0, 99]`. Incrementar `DeploymentPercentage` nunca expulsa a usuarios que ya estaban habilitados (*stickiness*), y dos flags distintos asignan *buckets* independientes al mismo usuario.
- **Integridad y normalización de datos:** las claves de flags se normalizan a mayúsculas (`Trim().ToUpperInvariant()`) y se protegen con un índice único en SQLite (`HasIndex(f => f.Key).IsUnique()`). Los identificadores de usuario en *whitelist* se limpian de espacios y duplicados de forma insensible a mayúsculas.
- **Marcas temporales en UTC:** la fecha de creación (`CreatedAt`) se genera y almacena siempre en tiempo universal coordinado (`DateTime.UtcNow`).
- **Desacoplamiento cliente-servidor:** el frontend React se comunica exclusivamente a través de la API REST bajo `/api/featureflag`, empleando proxy de desarrollo en Vite (`/api` → `http://localhost:5125`) y política CORS (`AllowFrontend`) en el backend.
- **Separación de responsabilidades en 3 capas:** la lógica de negocio y el motor de evaluación (`Core`) no dependen de Entity Framework Core ni de ASP.NET Core, relacionándose con la persistencia únicamente mediante la interfaz `IFeatureFlagRepository`.
- **Inicialización reproducible (*seeding* automático):** al arrancar el servidor, `Program.cs` asegura la creación del esquema (`EnsureCreated()`) y siembra 4 flags de demostración si la base de datos está vacía.
