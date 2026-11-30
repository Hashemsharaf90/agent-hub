# Agent Hub — Plan del proyecto y grafo de dependencias

> Estado: **aprobado** · 2026-11-30
> Fuente de verdad: GitHub Issues + Project. Este documento se genera a partir de `scripts/github/backlog/*.md` (validar con `node scripts/github/backlog.mjs`).
> Números de issue = números de GitHub (repositorio nuevo, creadas en orden).

## 1. Hitos

| Hito | Issues | Resultado |
|---|---|---|
| **M0 · Fundaciones** | #1–#13 | Monorepo, CI, contratos, `PlanningFs`, `ApplyEngine`, backups, edición JSON/TOML, SKILL.md, secretos, testkit |
| **M1 · Core y adaptadores** | #14–#25 | Spike de verificación, adaptadores Claude Code y Codex, registro, fuentes local/GitHub, catálogo, servicios de skills y MCP |
| **M2 · API** | #26–#29 | Servidor local seguro y rutas |
| **M3 · Interfaz** | #30–#39 | Shell, capa de datos, revisión de cambios, dashboard, skills, MCP, backups |
| **M4 · Integración** | #40–#44, #56 | Integración, E2E, smoke con harnesses reales, guía de usuario, release 0.1.0 |
| **Extensiones** | #45–#55 | OpenCode, Gemini CLI, ámbito de proyecto, llavero, drift, escritorio, adopción, explorador, health-check MCP, i18n, accesibilidad |

## 2. Grafo de dependencias

Azul grueso = camino crítico · rosa = reservada a humanos · gris = extensión. Una flecha `A → B` significa "B depende de A".

```mermaid
flowchart LR
  subgraph W0["Ola 0"]
    I1["#1 Andamiaje del monorepo"]
    I18["#18 Verificar con harnesses reales los mec"]
  end
  subgraph W1["Ola 1"]
    I2["#2 Workflow de GitHub Actions"]
    I3["#3 Modelo de dominio y esquemas zod"]
    I7["#7 Sandbox de HOME y fixtures realistas d"]
    I8["#8 Edición JSON preservando formato y esc"]
    I9["#9 Edición TOML preservando comentarios y"]
    I30["#30 Shell de la aplicación"]
  end
  subgraph W2["Ola 2"]
    I4["#4 Contrato del API HTTP, cliente tipado"]
    I5["#5 Environment, PathGuard y PlanningFs"]
    I12["#12 Parser y validador de SKILL.md"]
    I13["#13 Detección y redacción de secretos"]
  end
  subgraph W3["Ola 3"]
    I6["#6 Interfaz HarnessAdapter, AdapterRegist"]
    I10["#10 Servicio de backups"]
    I19["#19 Registro canónico y almacén de skills"]
    I20["#20 Fuente de skills local y descubrimient"]
    I26["#26 Esqueleto Hono, seguridad localhost y"]
    I31["#31 Capa de datos  y mocks MSW"]
  end
  subgraph W4["Ola 4"]
    I11["#11 ApplyEngine y PlanStore"]
    I14["#14 Detección y gestión de skills"]
    I15["#15 Gestión de servidores MCP"]
    I16["#16 Detección y gestión de skills"]
    I17["#17 Gestión de servidores MCP"]
    I21["#21 Fuente de skills GitHub"]
    I22["#22 Catálogo unificado de harnesses, skill"]
    I32["#32 Revisión de cambios"]
    I33["#33 Dashboard de harnesses"]
  end
  subgraph W5["Ola 5"]
    I23["#23 SkillService"]
    I25["#25 McpService"]
    I29["#29 Rutas de planes y backups"]
    I34["#34 Catálogo de skills con matriz de activ"]
    I35["#35 Detalle de skill"]
    I36["#36 Asistente de instalación de skills"]
    I37["#37 Listado de servidores MCP con matriz p"]
    I38["#38 Formulario de alta y edición de servid"]
    I39["#39 Vista de cambios y backups con restaur"]
    I42["#42 Verificación automática opt-in con har"]
  end
  subgraph W6["Ola 6"]
    I24["#24 Comprobación y aplicación de actualiza"]
    I27["#27 Rutas de harnesses y skills"]
    I28["#28 Rutas de servidores MCP"]
  end
  subgraph W7["Ola 7"]
    I40["#40 Integración web ↔ servidor y modo de d"]
  end
  subgraph W8["Ola 8"]
    I41["#41 Pruebas end-to-end con Playwright sobr"]
    I43["#43 Guía de usuario y FAQ de seguridad"]
  end
  subgraph W9["Ola 9"]
    I44["#44 Publicación de la versión 0.1.0"]
  end
  subgraph Wext["Extensiones"]
    I45["#45 Adaptador para OpenCode"]
    I46["#46 Adaptador para Gemini CLI"]
    I47["#47 Ámbito de proyecto"]
    I48["#48 Almacenamiento de secretos en el llave"]
    I49["#49 Detección de cambios externos  y refre"]
    I50["#50 Empaquetado como aplicación de escrito"]
    I51["#51 Adoptar skills externas en el almacén"]
    I52["#52 Explorador de skills  y evaluación de"]
    I53["#53 Comprobación de salud de servidores MC"]
    I54["#54 Internacionalización completa ES/EN"]
    I55["#55 Auditoría de accesibilidad"]
  end
  I1 --> I2
  I1 --> I3
  I3 --> I4
  I3 --> I5
  I3 --> I6
  I5 --> I6
  I7 --> I6
  I1 --> I7
  I1 --> I8
  I1 --> I9
  I5 --> I10
  I5 --> I11
  I8 --> I11
  I10 --> I11
  I3 --> I12
  I3 --> I13
  I6 --> I14
  I7 --> I14
  I8 --> I14
  I12 --> I14
  I18 --> I14
  I6 --> I15
  I7 --> I15
  I8 --> I15
  I18 --> I15
  I6 --> I16
  I7 --> I16
  I9 --> I16
  I12 --> I16
  I18 --> I16
  I6 --> I17
  I7 --> I17
  I9 --> I17
  I18 --> I17
  I5 --> I19
  I12 --> I20
  I20 --> I21
  I6 --> I22
  I19 --> I22
  I6 --> I23
  I11 --> I23
  I19 --> I23
  I20 --> I23
  I22 --> I23
  I21 --> I24
  I23 --> I24
  I6 --> I25
  I11 --> I25
  I13 --> I25
  I19 --> I25
  I22 --> I25
  I4 --> I26
  I5 --> I26
  I22 --> I27
  I23 --> I27
  I26 --> I27
  I25 --> I28
  I26 --> I28
  I10 --> I29
  I11 --> I29
  I26 --> I29
  I1 --> I30
  I4 --> I31
  I30 --> I31
  I31 --> I32
  I31 --> I33
  I31 --> I34
  I32 --> I34
  I31 --> I35
  I31 --> I36
  I32 --> I36
  I31 --> I37
  I32 --> I37
  I31 --> I38
  I32 --> I38
  I31 --> I39
  I32 --> I39
  I27 --> I40
  I28 --> I40
  I29 --> I40
  I33 --> I40
  I34 --> I40
  I36 --> I40
  I37 --> I40
  I38 --> I40
  I40 --> I41
  I14 --> I42
  I15 --> I42
  I16 --> I42
  I17 --> I42
  I40 --> I43
  I40 --> I44
  I41 --> I44
  I43 --> I44
  I6 --> I45
  I42 --> I45
  I6 --> I46
  I42 --> I46
  I23 --> I47
  I25 --> I47
  I13 --> I48
  I25 --> I48
  I22 --> I49
  I40 --> I49
  I40 --> I50
  I23 --> I51
  I21 --> I52
  I36 --> I52
  I25 --> I53
  I40 --> I54
  I40 --> I55
  classDef human fill:#fde2e4,stroke:#c9184a;
  classDef ext fill:#eee,stroke:#999,color:#666;
  classDef crit fill:#dbeafe,stroke:#1d4ed8,stroke-width:2px;
  class I2,I12,I33,I35,I39,I43,I54,I55 human;
  class I45,I46,I47,I48,I49,I50,I51,I52,I53 ext;
  class I1,I3,I5,I10,I11,I23,I27,I40,I41,I44 crit;
```

**Camino crítico** (ponderado S=1, M=2, L=3): #1 → #3 → #5 → #10 → #11 → #23 → #27 → #40 → #41 → #44.
**Issues que más trabajo desbloquean** (descendientes transitivos): #1 (53), #3 (47), #5 (31), #7 (26), #6 (25), #8 (24), #4 (22), #12 (21), #10 (19).

## 3. Clasificación de tareas

| Categoría | Issues |
|---|---|
| **Fundamentales** (desbloquean a la mayoría) | #1, #3, #5, #6, #7, #8, #9, #11 |
| **Paralelizables** (sin ficheros compartidos dentro de su ola) | Ola 1: #2, #3, #7, #8, #9, #30 · Ola 2: #4, #5, #12, #13 · Ola 3: #6, #10, #19, #20, #26, #31 · Ola 4: #11, #14–#17, #21, #22, #32, #33 · Ola 5: #23, #25, #29, #34–#39, #42 |
| **Bloqueadas** (en Backlog al inicio) | Todas salvo #1 y #18 |
| **Integración** | #23 y #25 (core), #27–#29 (API), #40 (web↔server), #41 (E2E), #42 (harnesses reales) |
| **Mejoras opcionales** | #24 (P1), #33, #35, #39, #43 (P1), #45–#55 |
| **Spikes / reducción de riesgo** | #9 (TOML, R1), #18 (mecanismos nativos, R5) |

Distribución por dificultad (para incorporar colaboradores de distintos niveles):

| Complejidad | Issues |
|---|---|
| **S** (unas horas; buenas primeras issues) | #2, #12, #18, #29, #33, #35, #39, #43, #44, #54, #55 |
| **M** | #1, #3–#8, #10, #11, #13–#17, #19–#22, #24, #26–#28, #30–#32, #34, #37, #38, #40–#42, #45, #46, #48–#53 |
| **L** (requiere experiencia) | #9, #23, #25, #36, #47 |

## 4. Olas de ejecución

Una ola empieza cuando están integradas las dependencias de sus issues; no hace falta esperar a que termine toda la ola anterior (el orquestador mueve a *Ready* issue por issue).

| Ola | Issues | Notas |
|---|---|---|
| 0 | #1, #18 | Andamiaje + verificación de mecanismos nativos (sin código de producción). |
| 1 | #2, #3, #7, #8, #9, #30 | Todas dependen solo de #1. Directorios disjuntos. |
| 2 | #4, #5, #12, #13 | Dependen de #3. |
| 3 | #6, #10, #19, #20, #26, #31 | |
| 4 | #11, #14, #15, #16, #17, #21, #22, #32, #33 | Adaptadores en paralelo (4 paquetes/ficheros distintos). |
| 5 | #23, #25, #29, #34–#39, #42 | Servicios y vistas. |
| 6 | #24, #27, #28 | |
| 7 | #40 | Integración. |
| 8–9 | #41, #43 → #44 | E2E, documentación, release. |

## 5. Propuesta del primer grupo de tareas paralelas

**Grupo A (arranque inmediato, en paralelo):**

| Issue | Responsable propuesto | Motivo |
|---|---|---|
| #1 Andamiaje del monorepo | Subagente | Bloquea 53 issues; trabajo mecánico y bien definido. |
| #18 Spike de verificación con harnesses reales | Subagente (o humano con Claude Code y Codex instalados) | Reduce el riesgo R5 antes de los adaptadores; no toca código. |

**Grupo B (en cuanto se integre #1, en paralelo, máx. 4 agentes):**

| Issue | Responsable propuesto | Motivo |
|---|---|---|
| #3 Modelo de dominio (contracts) | Subagente | Segundo mayor desbloqueador (47). |
| #8 Edición JSON + escritura atómica | Subagente | Desbloquea adaptadores de Claude y el motor de aplicación. |
| #9 Spike + edición TOML | Subagente | Riesgo técnico #1; cuanto antes, mejor. |
| #7 Testkit (sandbox + fixtures) | Subagente | Necesario para la suite de contrato. |
| #2 CI | **Reservada a humanos** (`good first issue`) | Pequeña y autocontenida. Si sigue libre al cerrar el Grupo B, la toma un agente. |
| #30 Shell de la web | **Reservada a humanos** de forma preferente (frontend) | Independiente del backend hasta #31. |

**Reservadas a humanos en todo el plan** (`reserved:human`): #2, #12, #33, #35, #39, #43, #54, #55. Además, cualquier issue que un humano reclame primero.

## 6. Cómo regenerar / mantener

- Editar la issue en GitHub es la fuente de verdad; si cambian dependencias, actualizar también `scripts/github/backlog/*.md` y este documento.
- `node scripts/github/backlog.mjs` valida numeración, secciones obligatorias, dependencias y ciclos.
- `node scripts/github/create-issues.mjs <owner/repo>` crea etiquetas, hitos, issues y relaciones "blocked by" (idempotente).
- `node scripts/github/setup-project.mjs <owner/repo> --number <N>` configura el Project existente (estados, campos) y añade las issues; sin `--number`, lo crea (requiere el scope `project`). Project actual: https://github.com/users/nahuelcostac/projects/2
