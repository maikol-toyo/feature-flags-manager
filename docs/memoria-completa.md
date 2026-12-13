<div align="center">

# Universidad Europea del Atlántico
### Grado en Ingeniería Informática — Sistemas Distribuidos

<br>

## MEMORIA DEL PROYECTO FINAL

# Feature Flags Manager
### Servicio Distribuido SOA/REST de Gestión y Evaluación Determinística de Feature Flags

<br>

**Integrantes:** *[Completar nombres y apellidos]*  
**Profesor:** Daniel Iglesias Santamaría  
**Fecha:** Diciembre de 2026

</div>

---

## Tabla de Contenidos

1. [Introducción y Objetivos del Proyecto](#1-introducción-y-objetivos-del-proyecto)
2. [Análisis y Especificación de Requisitos](#2-análisis-y-especificación-de-requisitos)
   - 2.1 [Requisitos Funcionales](#21-requisitos-funcionales)
   - 2.2 [Modelado del Dominio](#22-modelado-del-dominio)
   - 2.3 [Requisitos No Funcionales](#23-requisitos-no-funcionales)
3. [Arquitectura del Sistema (SOA / REST)](#3-arquitectura-del-sistema-soa--rest)
   - 3.1 [Capas y Desacoplamiento](#31-capas-y-desacoplamiento)
   - 3.2 [Diagrama Esquemático de la Arquitectura](#32-diagrama-esquemático-de-la-arquitectura)
   - 3.3 [Contrato de la API REST y Algoritmo SHA-256](#33-contrato-de-la-api-rest-y-algoritmo-sha-256)
4. [Implementación del Servidor](#4-implementación-del-servidor)
   - 4.1 [Stack Tecnológico y Paquetes NuGet](#41-stack-tecnológico-y-paquetes-nuget)
   - 4.2 [Descripción de la Base de Datos y Datos Iniciales](#42-descripción-de-la-base-de-datos-y-datos-iniciales)
5. [Interfaz de Usuario](#5-interfaz-de-usuario)
   - 5.1 [Comunicación con el Servidor y Gestión de Estado](#51-comunicación-con-el-servidor-y-gestión-de-estado)
   - 5.2 [Pantallas y Flujo de Usuario](#52-pantallas-y-flujo-de-usuario)
6. [Programación Asíncrona y Gestión del Recurso Compartido](#6-programación-asíncrona-y-gestión-del-recurso-compartido)
   - 6.1 [Programación Asíncrona de Principio a Fin (Servidor y Cliente)](#61-programación-asíncrona-de-principio-a-fin-servidor-y-cliente)
   - 6.2 [Acceso al Recurso Compartido (`featureflags.db`)](#62-acceso-al-recurso-compartido-featureflagsdb)
7. [Despliegue Local y Guía de Demostración Práctica](#7-despliegue-local-y-guía-de-demostración-práctica)
8. [Limitaciones Conocidas, Decisiones de Diseño y Trabajo Futuro](#8-limitaciones-conocidas-decisiones-de-diseño-y-trabajo-futuro)

---

## 1. Introducción y Objetivos del Proyecto

**Feature Flags Manager** es una plataforma distribuida orientada a servicios (SOA/REST) para gestionar y evaluar indicadores de funcionalidad (*Feature Flags*) de manera centralizada y determinística, siguiendo el paradigma de herramientas industriales como *LaunchDarkly*.

Su objetivo principal es separar el despliegue de código de la activación de funcionalidades para los usuarios finales, permitiendo aplicar tres mecanismos de control combinados en tiempo real: un **interruptor maestro (*kill-switch*)**, una **lista blanca (*whitelist*)** de usuarios autorizados y un **despliegue gradual por porcentaje** mediante *hashing* determinístico SHA-256.

El proyecto da respuesta a todos los requisitos de la asignatura:

- **Servidor en tecnología .NET (REST):** API REST desarrollada en **.NET 10** (`ASP.NET Core`) organizada en tres capas (`Api`, `Core`, `Infrastructure`) con **Entity Framework Core 10** y persistencia en **SQLite**.
- **Especificación de requisitos y arquitectura:** definición formal de requisitos funcionales (`RF-01` a `RF-08`) y no funcionales, acompañada de modelado UML completo (Clases, Estados, Actores y Casos de Uso, Actividad) y diagrama esquemático de la arquitectura distribuida.
- **Interfaz de usuario desacoplada:** aplicación web SPA desarrollada en **React 19, TypeScript, Vite y Tailwind CSS 4** que integra el panel de administración, un simulador de evaluación y una tienda de demostración (*NovaShop*).
- **Comunicación SOA (REST):** intercambio sin estado (*stateless*) de mensajes HTTP/JSON bajo `/api/featureflag`, con soporte CORS y especificación OpenAPI en entorno de desarrollo.
- **Programación asíncrona y recurso compartido:** operaciones asíncronas de principio a fin (`async`/`await` en controlador, servicio y repositorio con Entity Framework Core Async en el servidor, y `fetch` asíncrono con `Promise.all` en el cliente), accediendo de forma concurrente al recurso compartido persistente (`featureflags.db`).

---

## 2. Análisis y Especificación de Requisitos

### 2.1 Requisitos Funcionales

| ID | Requisito Funcional | Descripción | Endpoint / Vista |
| :---: | :--- | :--- | :--- |
| **RF-01** | **Listado y sincronización de flags** | Listar todos los flags ordenados por `CreatedAt`, calcular métricas KPI (total, activos, desactivados y rollout promedio) y permitir recarga manual. | `GET /api/featureflag`<br>`/` (`FlagsPage`, `Layout`) |
| **RF-02** | **Búsqueda en tiempo real** | Filtrar el listado de flags por clave, descripción o usuario incluido en la *whitelist*. | Filtro en cliente<br>`/` (`FlagList`) |
| **RF-03** | **Consulta individual por clave** | Recuperar el detalle de un flag concreto a partir de su clave normalizada, devolviendo `404 Not Found` si no existe. | `GET /api/featureflag/{key}` |
| **RF-04** | **Creación de feature flag** | Dar de alta un flag validando clave única (`3–50` caracteres `[a-zA-Z0-9_-]`), descripción (`≤ 200`), porcentaje (`0–100`), lista blanca normalizada y estado inicial (`201 Created` o `409 Conflict`). | `POST /api/featureflag`<br>`FlagFormModal` |
| **RF-05** | **Edición de configuración** | Actualizar descripción, porcentaje de despliegue, usuarios en *whitelist* y estado manteniendo la clave inmutable. | `PUT /api/featureflag/{key}`<br>`FlagFormModal` |
| **RF-06** | **Activación / desactivación rápida** | Accionar el *kill-switch* global (`IsEnabled`) en un clic desde el listado sin perder el porcentaje ni la lista blanca guardados. | `PUT /api/featureflag/{key}`<br>`FlagList` (`toggleFlag`) |
| **RF-07** | **Eliminación de feature flag** | Borrar un flag de SQLite previa confirmación inline (`204 No Content` o `404 Not Found`). | `DELETE /api/featureflag/{key}`<br>`FlagList` |
| **RF-08** | **Evaluación determinística y demo en vivo** | Evaluar un flag para un `userId` siguiendo precedencia estricta (*kill-switch* → *whitelist* → *bucket* SHA-256), desde el Simulador, la tienda *NovaShop* (evaluando todos los flags en paralelo e incluyendo tarjetas dinámicas para flags personalizados) y aplicaciones externas. | `GET /api/featureflag/{key}/evaluate?userId=...`<br>`/simulator`, `/demo` |

---

### 2.2 Modelado del Dominio

#### Glosario y reglas de negocio clave
- **Precedencia estricta:** toda evaluación resuelve en el orden `Disabled` (`IsEnabled = false`) → `Whitelisted` (`userId` en `AllowedUsers`, *case-insensitive*) → `PercentageRollout` (`bucket < DeploymentPercentage`).
- **Determinismo y *stickiness*:** el *bucket* se calcula como `UInt32(SHA-256("KEY:userid")) % 100` en `[0, 99]`. Subir el porcentaje no expulsa a usuarios previamente habilitados, y dos flags distintos asignan *buckets* independientes al mismo usuario.
- **Unicidad e inmutabilidad de clave:** `Key` se normaliza a mayúsculas, tiene índice único en SQLite y no puede modificarse tras el alta.

#### Diagrama de Clases (Modelo del Dominio)

![Diagrama de Clases](imagenes/diagrama-clases.svg)

- **Trazabilidad con persistencia:** `FeatureFlag` es la única entidad persistida físicamente en SQLite (`AppDbContext.FeatureFlags`). `Usuario`, `Evaluacion`, `AplicacionCliente` y `Funcionalidad` son conceptos conceptuales y operativos del dominio que modelan la *whitelist* (agregación `o--`), la integración de funcionalidades en aplicaciones consumidoras (composición `*--`) y el acto cosificado de evaluar (`EvaluateFlagResponseDTO`), sin contaminar el modelo con clases de infraestructura ni estados del ciclo de vida.

#### Diagrama de Estados de `FeatureFlag`

![Diagrama de Estados de FeatureFlag](imagenes/diagrama-estados-featureflag.svg)

- Todo `FeatureFlag` se encuentra en exactamente uno de dos estados principales: **`Desactivado`** (*kill-switch* activo, conservando su porcentaje y lista blanca) o el estado compuesto **`Activo`**, particionado en **`SoloWhitelist`** (`0%`), **`DespliegueParcial`** (`1–99%`) y **`DespliegueTotal`** (`100%`). La operación `GET /{key}/evaluate` es de solo lectura y no provoca transiciones de estado.

#### Diagrama de Actores y Casos de Uso

![Diagrama de Actores y Casos de Uso](imagenes/diagrama-casos-uso.svg)

- Participan dos actores: **`Administrador`** (opera el panel de gestión CRUD, el simulador y la vista previa interactiva) y **`Aplicación Cliente`** (actor externo de sistema que consume directamente el endpoint REST de evaluación).

#### Diagrama de Actividad — Motor de Evaluación Determinística

![Diagrama de Actividad de Evaluación](imagenes/diagrama-actividad-evaluacion.svg)

---

### 2.3 Requisitos No Funcionales

- **Sin estado (*stateless*):** la API REST no almacena sesiones en memoria; cada solicitud es autocontenida.
- **Determinismo e idempotencia:** la función de *hashing* SHA-256 garantiza respuestas idénticas y reproducibles para una misma entrada `(key, userId)` y configuración.
- **Integridad de datos:** normalización sistemática de claves y usuarios e índice único sobre `Key` en SQLite.
- **Fechas en UTC:** `CreatedAt` se genera y persiste en formato UTC (`DateTime.UtcNow`).
- **Desacoplamiento cliente-servidor:** comunicación exclusiva sobre HTTP/JSON (`/api/featureflag`) con política CORS habilitada y proxy de desarrollo en Vite.

---

## 3. Arquitectura del Sistema (SOA / REST)

### 3.1 Capas y Desacoplamiento

1. **Capa de Presentación (`frontend/`):** SPA en React 19 + TypeScript + Vite (`http://localhost:5173`), con proxy `/api` → `http://localhost:5125`, contexto global (`FeatureFlagsContext`) y cliente HTTP desacoplado (`featureFlagApi.ts`).
2. **Capa de Servicios (`FeatureFlagsManager/`):** API REST en .NET 10 (`http://localhost:5125`) dividida en tres proyectos:
   - **`Api`:** `FeatureFlagController` (`async Task`), CORS, OpenAPI y `SeedDemoFlags`.
   - **`Core`:** modelo `FeatureFlag`, DTOs (`record`) con `DataAnnotations`, interfaces asíncronas `IFeatureFlagService` / `IFeatureFlagRepository` y servicio `FeatureFlagService`.
   - **`Infrastructure`:** `AppDbContext` y `FeatureFlagRepository` (`ToListAsync`, `FirstOrDefaultAsync`, `AddAsync`, `SaveChangesAsync`).
3. **Capa de Persistencia:** base de datos relacional embebida **SQLite** (`FeatureFlagsManager/Api/featureflags.db`).

### 3.2 Diagrama Esquemático de la Arquitectura

![Diagrama Esquemático de Arquitectura](imagenes/diagrama-arquitectura.svg)

### 3.3 Contrato de la API REST y Algoritmo SHA-256

| Método | Ruta | Respuestas | Propósito |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/featureflag` | `200 OK` | Listado completo ordenado por `CreatedAt`. |
| `GET` | `/api/featureflag/{key}` | `200 OK`, `404 Not Found` | Detalle individual de un flag. |
| `POST` | `/api/featureflag` | `201 Created`, `400`, `409 Conflict` | Alta de nuevo flag con clave única. |
| `PUT` | `/api/featureflag/{key}` | `200 OK`, `400`, `404 Not Found` | Actualización de descripción, porcentaje, *whitelist* y estado. |
| `DELETE` | `/api/featureflag/{key}` | `204 No Content`, `404 Not Found` | Eliminación física del flag. |
| `GET` | `/api/featureflag/{key}/evaluate?userId=...` | `200 OK`, `400`, `404 Not Found` | Evaluación determinística para un usuario. |

El cálculo de *bucket* en `FeatureFlagService.ComputeBucket` toma la entrada `"{KEY_UPPER}:{user_lower}"`, obtiene su hash mediante `SHA256.HashData`, convierte los 4 primeros bytes con `BitConverter.ToUInt32` y calcula `hashNumber % 100`. Si el *bucket* resultante es estrictamente menor que `DeploymentPercentage`, la evaluación devuelve `isEnabled: true`.

---

## 4. Implementación del Servidor

### 4.1 Stack Tecnológico y Paquetes NuGet

La solución está compilada sobre **.NET 10 (`net10.0`)** con inyección de dependencias `Scoped` para `AppDbContext`, `IFeatureFlagRepository` e `IFeatureFlagService`.

| Proyecto | Paquete NuGet | Versión | Uso en el proyecto |
| :--- | :--- | :---: | :--- |
| `Api` | `Microsoft.AspNetCore.OpenApi` | `10.0.15` | Generación de especificación OpenAPI en desarrollo. |
| `Infrastructure` | `Microsoft.EntityFrameworkCore.Sqlite` | `10.0.16` | Proveedor de Entity Framework Core para SQLite. |

### 4.2 Descripción de la Base de Datos y Datos Iniciales

`AppDbContext` define el `DbSet<FeatureFlag> FeatureFlags` con clave primaria `Id` (`Guid`), restricción de longitud (`Key ≤ 50`, `Description ≤ 200`) e índice único sobre `Key`. Al iniciar, `Program.cs` invoca `db.Database.EnsureCreated()` y `SeedDemoFlags(db)`, cargando 4 flags iniciales si la tabla está vacía:

| Flag (`Key`) | Estado | Rollout | Lista blanca (`AllowedUsers`) | Qué demuestra |
| :--- | :---: | :---: | :--- | :--- |
| `DARK_MODE` | Activo | `50%` | `ana_dev`, `profe_demo` | *Whitelist*, rollout determinístico y cambio de tema. |
| `NEW_CHECKOUT_UI` | Activo | `25%` | `qa_tester` | Rollout progresivo y checkout exprés 1-Click. |
| `BETA_AI_ASSISTANT` | Activo | `0%` | `maria_beta`, `carlos_vip` | Acceso exclusivo por lista blanca. |
| `BLACK_FRIDAY_BANNER` | Desactivado | `100%` | `admin_01` | *Kill-switch* global prevaleciendo sobre 100% y *whitelist*. |

---

## 5. Interfaz de Usuario

### 5.1 Comunicación con el Servidor y Gestión de Estado

El frontend está construido con **React 19**, **TypeScript 5.8**, **React Router 7**, **Vite 6**, **Tailwind CSS 4** y **Lucide React**.

1. **Cliente HTTP (`featureFlagApi.ts`):** encapsula las 6 operaciones REST mediante `fetch` asíncrono, traduciendo respuestas de error (`400`, `404`, `409`) a instancias `ApiError`.
2. **Estado global (`FeatureFlagsContext.tsx`):** gestiona el catálogo cargado, el indicador de conectividad del servidor, los bloqueos de botones por operación en curso (`togglingKey`, `deletingKey`) y los avisos emergentes (*toast*).

### 5.2 Pantallas y Flujo de Usuario

- **Gestión de Feature Flags (`/`):** KPIs globales, buscador en tiempo real, listado con barra de porcentaje, etiquetas de *whitelist*, interruptor rápido de *kill-switch*, confirmación inline de borrado y modal crear/editar (`FlagFormModal`).
- **Simulador de Evaluación (`/simulator`):** selección de flag, entrada de `userId` (con los 3 usuarios rápidos `ana_dev`, `carlos_99` y `sofia_22` y pistas dinámicas), tarjeta de veredicto con motivo de precedencia y barra visual del *bucket* `0–99` frente al umbral porcentual.
- **App Demo — *NovaShop* (`/demo`):** tienda simulada con selector de sesión de usuario que evalúa en paralelo (`Promise.all`) **todos los flags registrados** en el servidor: los 4 flags conocidos adaptan dinámicamente el tema visual (`DARK_MODE`), campaña y cupones promocionales (`BLACK_FRIDAY_BANNER`), flujo de compra clásico de 3 pasos vs. *Express 1-Click* (`NEW_CHECKOUT_UI`) y el chat asistente *Nova AI* (`BETA_AI_ASSISTANT`), mientras que cualquier flag personalizado habilitado para la sesión se muestra automáticamente como una tarjeta destacada en la tienda.

---

## 6. Programación Asíncrona y Gestión del Recurso Compartido

### 6.1 Programación Asíncrona de Principio a Fin (Servidor y Cliente)

El proyecto implementa programación asíncrona en ambos extremos de la arquitectura distribuida:

- **Servidor (.NET 10):** toda la cadena de ejecución es no bloqueante (`async` / `await` y `Task<T>`): los 6 endpoints de `FeatureFlagController` esperan a `FeatureFlagService`, que a su vez delega en `FeatureFlagRepository` empleando los métodos asíncronos de Entity Framework Core (`ToListAsync`, `FirstOrDefaultAsync`, `AddAsync` y `SaveChangesAsync`), evitando bloquear hilos del *thread pool* ante peticiones concurrentes.
- **Cliente (React + TypeScript):** todas las llamadas HTTP en `featureFlagApi.ts` y `FeatureFlagsContext.tsx` operan con `async`/`await` sobre `fetch`. En `DemoAppPage.tsx`, la evaluación simultánea de todo el catálogo de flags para el usuario activo se ejecuta en paralelo mediante `Promise.all`, con degradación segura (`false`) ante errores individuales.

### 6.2 Acceso al Recurso Compartido (`featureflags.db`)

El recurso compartido persistente es la base de datos SQLite (`FeatureFlagsManager/Api/featureflags.db`), consultada y modificada de forma concurrente por el panel administrativo, el simulador y las aplicaciones cliente. Su consistencia se apoya en:

- **Contextos `Scoped` por petición HTTP** en ASP.NET Core, evitando compartir instancias de `AppDbContext` entre hilos concurrentes.
- **Índice único sobre `Key`** en SQLite, impidiendo duplicados incluso ante creaciones simultáneas.
- **Transacciones atómicas de SQLite** gestionadas por Entity Framework Core en cada operación de escritura (`await SaveChangesAsync()`).

---

## 7. Despliegue Local y Guía de Demostración Práctica

### Arranque del entorno local

1. **Servidor REST (.NET 10):**
   ```powershell
   dotnet run --project FeatureFlagsManager/Api/Api.csproj
   ```
   Disponible en `http://localhost:5125` (`/api/featureflag`).

2. **Cliente web (React + TypeScript):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Disponible en `http://localhost:5173` (con proxy automático `/api` → `:5125`).

### Casos verificados para la demostración en vivo (10 minutos)

- **`DARK_MODE` (`50%`):** `ana_dev` → Habilitado (`Whitelisted`); `carlos_99` → Habilitado (`PercentageRollout`, Bucket `42`); `sofia_22` → Deshabilitado (`PercentageRollout`, Bucket `69`). Al subir el despliegue a **`75%`**, `sofia_22` pasa a Habilitado mientras `carlos_99` conserva su Bucket `42`.
- **`NEW_CHECKOUT_UI` (`25%`):** `qa_tester` → Habilitado (`Whitelisted`); `elena_05` → Bucket `30` (se habilita al subir a `35%`); `carlos_99` → Bucket `86` (independencia de hash entre flags).
- **`BETA_AI_ASSISTANT` (`0%`):** `maria_beta` → Habilitado (`Whitelisted`); `carlos_99` → Deshabilitado (`PercentageRollout`).
- **`BLACK_FRIDAY_BANNER` (Desactivado, `100%`):** `admin_01` → Deshabilitado (`Disabled`) pese a estar en *whitelist* y al `100%`; al activar el interruptor rápido en `/`, el banner y los descuentos aparecen inmediatamente en *NovaShop*.

---

## 8. Limitaciones Conocidas, Decisiones de Diseño y Trabajo Futuro

- **Propagación de `CancellationToken`:** toda la cadena del servidor ya es asíncrona (`async Task<T>` + EF Core Async), pero como refinamiento técnico conviene propagar `CancellationToken` desde el controlador hasta el repositorio para abortar consultas cuando el cliente cancele la petición.
- **Control explícito de concurrencia y escalado horizontal:** en el prototipo actual SQLite gestiona el bloqueo transaccional sobre un único nodo junto con contextos `Scoped` e índice único en `Key`. Para entornos multi-instancia o alta contención de escritura se recomienda activar SQLite en modo `WAL`, incorporar control de concurrencia optimista (`RowVersion`/`ETag`) o exclusión mutua explícita (`SemaphoreSlim`), y eventualmente migrar a un motor cliente-servidor (PostgreSQL / SQL Server).
- **Seguridad y separación de credenciales:** el entorno local prescinde de autenticación para agilizar la demostración; en producción convendría proteger la gestión CRUD con JWT y roles, y el endpoint `/evaluate` mediante API Keys por aplicación cliente.
- **Caché de evaluaciones y multi-entorno:** incorporar caché en memoria o Redis con invalidación tras cada escritura, junto con soporte para entornos (`Dev`/`Staging`/`Prod`) e historial de auditoría de cambios.
