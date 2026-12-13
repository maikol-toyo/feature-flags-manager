# Documentación — Feature Flags Manager

Documentación técnica y académica del proyecto **Feature Flags Manager**, organizada de forma modular para consulta en GitHub y consolidada en un único archivo listo para exportar a PDF.

---

## Índice de capítulos

| Sección | Documento | Contenido principal |
| :---: | :--- | :--- |
| **01** | [Introducción y Requisitos](01-introduccion-y-requisitos.md) | Propósito del proyecto, cumplimiento de la consigna de Sistemas Distribuidos, requisitos funcionales (`RF-01` a `RF-08`) y no funcionales |
| **02** | [Modelado del Dominio](02-modelado-del-dominio.md) | Glosario, reglas de negocio, Diagrama de Clases, Diagrama de Estados de `FeatureFlag`, Actores y Casos de Uso y flujo de evaluación |
| **03** | [Arquitectura del Sistema (SOA / REST)](03-arquitectura-del-sistema.md) | Arquitectura distribuida en 3 capas, diagrama esquemático, contrato REST completo y algoritmo determinístico SHA-256 |
| **04** | [Implementación del Servidor y del Cliente](04-implementacion-servidor-y-cliente.md) | Stack tecnológico, paquetes NuGet y npm, diccionario de datos SQLite, *seeding* inicial y pantallas de la SPA |
| **05** | [Programación Asíncrona y Recurso Compartido](05-asincronia-y-recurso-compartido.md) | Asincronía de extremo a extremo (`async`/`await` + EF Core Async en backend, `Promise.all` en cliente) y gestión de SQLite (`featureflags.db`) |
| **06** | [Despliegue, Guía de Demostración y Trabajo Futuro](06-despliegue-guia-demo-y-futuro.md) | Arranque local, guión para la presentación práctica de 10 minutos, limitaciones conocidas y líneas de evolución |
| **PDF** | [Memoria Completa Consolidada](memoria-completa.md) | Documento único que reúne todas las secciones anteriores con portada e índice, listo para exportar a PDF |

---

## Catálogo de diagramas (`docs/diagramas/` y `docs/imagenes/`)

| Diagrama | Fuente PlantUML | Imagen SVG | Propósito |
| :--- | :--- | :--- | :--- |
| **Diagrama de Clases (Modelo del Dominio)** | [diagrama-clases.puml](diagramas/diagrama-clases.puml) | [diagrama-clases.svg](imagenes/diagrama-clases.svg) | Estructura conceptual del dominio (`AplicacionCliente`, `Funcionalidad`, `FeatureFlag`, `Usuario`, `Evaluacion`, `MotivoEvaluacion`) |
| **Diagrama de Estados (`FeatureFlag`)** | [diagrama-estados-featureflag.puml](diagramas/diagrama-estados-featureflag.puml) | [diagrama-estados-featureflag.svg](imagenes/diagrama-estados-featureflag.svg) | Ciclo de vida completo de un flag: `Desactivado` (*kill-switch*) y estado compuesto `Activo` (`SoloWhitelist`, `DespliegueParcial`, `DespliegueTotal`) |
| **Diagrama de Actores y Casos de Uso** | [diagrama-casos-uso.puml](diagramas/diagrama-casos-uso.puml) | [diagrama-casos-uso.svg](imagenes/diagrama-casos-uso.svg) | Actores (`Administrador` y `Aplicación Cliente`) y las 10 funcionalidades del sistema con relaciones `«extend»` e `«include»` |
| **Diagrama Esquemático de Arquitectura** | [diagrama-arquitectura.puml](diagramas/diagrama-arquitectura.puml) | [diagrama-arquitectura.svg](imagenes/diagrama-arquitectura.svg) | Vista distribuida SOA/REST entre SPA React, API .NET 10 (`Api` / `Core` / `Infrastructure`) y base de datos SQLite |
| **Diagrama de Actividad — Evaluación** | [diagrama-actividad-evaluacion.puml](diagramas/diagrama-actividad-evaluacion.puml) | [diagrama-actividad-evaluacion.svg](imagenes/diagrama-actividad-evaluacion.svg) | Flujo distribuido entre Cliente, API y Core/SQLite aplicando precedencia estricta y *hashing* SHA-256 |

---

## Cómo exportar el PDF final

1. Todas las imágenes vectoriales (`.svg`) ya están generadas en `docs/imagenes/` y enlazadas automáticamente en cada capítulo y en la memoria consolidada.
2. Si modificas algún archivo `.puml` en `docs/diagramas/`, vuelve a exportarlo como `.svg` en `docs/imagenes/` conservando el mismo nombre base.
3. Abre [memoria-completa.md](memoria-completa.md), completa los nombres de los integrantes en la portada y expórtalo directamente a PDF (por ejemplo, con *Markdown PDF* en VS Code, Pandoc o Typora).
