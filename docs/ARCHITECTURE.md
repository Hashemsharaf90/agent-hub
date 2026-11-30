# Agent Hub — Arquitectura

> Estado: **borrador para aprobación** · 2026-11-30
> Contratos de código en [INTERFACES.md](INTERFACES.md). Formatos nativos en [research/harness-formats.md](research/harness-formats.md).

## 1. Visión general

Agent Hub es una **aplicación web local**: un proceso Node.js (`agent-hub`) que sirve una SPA React y una API HTTP en `127.0.0.1`. Toda la lógica vive en paquetes TypeScript independientes del transporte, de modo que más adelante puede envolverse en una app de escritorio sin reescribirla.

```
┌──────────────────────────── navegador (localhost) ───────────────────────────┐
│ apps/web  (React SPA)                                                        │
│   vistas: Dashboard · Skills · MCP · Cambios y backups                       │
│   usa @agent-hub/contracts (tipos + cliente HTTP tipado)                     │
└───────────────────────────────▲──────────────────────────────────────────────┘
                                │ HTTP JSON + token de sesión
┌───────────────────────────────┴──────────────────────────────────────────────┐
│ apps/server  (Hono)   rutas finas → servicios del core; seguridad localhost  │
├──────────────────────────────────────────────────────────────────────────────┤
│ packages/core                                                                │
│   servicios: Catalog · Skill · Mcp · Backup · Update                         │
│   motor: PlanningFs (fs virtual) → ChangePlan → ApplyEngine (backup+atómico) │
│   store: registro canónico (~/.agent-hub)  ·  fuentes de skills (local, git) │
│   AdapterRegistry ──────────────┬──────────────────────┐                     │
├─────────────────────────────────┼──────────────────────┼─────────────────────┤
│ packages/adapter-claude-code    │ packages/adapter-codex│  (futuros: opencode,│
│   detect · skills · mcp         │   detect · skills · mcp│   gemini-cli, …)    │
├─────────────────────────────────┴──────────────────────┴─────────────────────┤
│ packages/config-io  edición quirúrgica JSON/TOML · escritura atómica          │
└──────────────────────────────────────────────────────────────────────────────┘
        ficheros nativos: ~/.claude/…, ~/.claude.json, ~/.codex/config.toml, ~/.agents/skills
```

## 2. Elección tecnológica

**Propuesta: TypeScript de extremo a extremo** — Node.js 22 LTS, pnpm workspaces, React 19 + Vite, Hono, zod, Vitest, Biome.

| Alternativa | Valoración |
|---|---|
| **App web local (Node + React)** ✅ | Un solo lenguaje para todos los colaboradores; los propios harnesses son herramientas Node/CLI, así que Node ya está instalado en el público objetivo; se distribuye con `npx agent-hub`; tests rápidos sin GUI nativa. |
| Tauri (Rust + webview) | Binario pequeño y buen modelo de permisos, pero añade Rust a la base de código y al onboarding; la lógica de ficheros se partiría en dos lenguajes. **Opción de empaquetado futuro** (sidecar Node). |
| Electron | Empaquetado sencillo reutilizando todo el código, pero ~150 MB y más superficie de ataque. **Opción futura** si se pide app de escritorio. |
| CLI/TUI | No cumple el objetivo de "visual y accesible". |

Decisión: la arquitectura mantiene la UI separada de la lógica por una API HTTP tipada; envolverla después en Tauri/Electron es una extensión, no una reescritura (ADR-001).

## 3. Módulos y límites

Cada directorio tiene un **propietario por issue**: una issue sólo modifica los ficheros de su módulo (ver [PLAN.md](PLAN.md)). Las dependencias entre paquetes son **acíclicas** y sólo en el sentido indicado:

```
contracts ◀── config-io ◀── core ◀── adapter-* ◀── server ──▶ (sirve) web
    ▲                          ▲                     │          │
    └──────────────────────────┴──── testkit ◀── (tests) ───────┘
web depende sólo de contracts (nunca de core ni de Node).
```

| Paquete | Responsabilidad | No hace |
|---|---|---|
| `packages/contracts` | Esquemas zod y tipos del dominio (Harness, Skill, McpServer, ChangePlan, Backup, Diagnostic) y del API HTTP; cliente HTTP tipado. **Apto para navegador.** | Nada de E/S. |
| `packages/config-io` | `editJson()` (via `jsonc-parser`), `editToml()` (preservando comentarios), `atomicWrite()`. | No conoce harnesses. |
| `packages/core` | `Environment`, `PathGuard` (prohíbe escribir fuera de raíces permitidas y en `neverTouch`), `PlanningFs`, `ApplyEngine`, `BackupService`, `Registry` (store canónico), fuentes de skills (`local`, `github`), parser de `SKILL.md`, redacción de secretos, `AdapterRegistry`, servicios `CatalogService`, `SkillService`, `McpService`, `UpdateService`, y la **suite de contrato de adaptadores** (`@agent-hub/core/testing`). | No conoce detalles de ningún harness concreto. No escribe ficheros salvo a través de `ApplyEngine`. |
| `packages/adapter-claude-code` | Detección, lectura y *planificación* de cambios de skills y MCP para Claude Code. | No escribe: sólo "escribe" en el `PlanningFs`. |
| `packages/adapter-codex` | Igual para Codex. | Ídem. |
| `packages/testkit` | `createSandbox()` (HOME temporal con fixtures realistas), fixtures de configuraciones reales anonimizadas, `fakeHarnessBinaries`, helpers de aserción. | Sólo para tests/desarrollo. |
| `apps/server` | App Hono: seguridad localhost, rutas que delegan en servicios, caché de planes, servir la SPA, ejecutable `agent-hub [--home dir] [--port n] [--no-open]`. | Sin lógica de negocio. |
| `apps/web` | SPA: vistas, componentes, estado de servidor con TanStack Query, mocks MSW generados desde `contracts`. | Sin acceso a disco. |

## 4. Modelo de funcionamiento: observar → planificar → revisar → aplicar

Toda mutación sigue el mismo flujo, que es a la vez la característica de seguridad y la de UX ("inspeccionar cambios"):

1. **Observar.** Los adaptadores leen los ficheros nativos (`list()`), el core lee su registro. El catálogo es la fusión de ambos. *Los ficheros nativos son la verdad sobre el estado actual*; el registro de Agent Hub sólo guarda lo que no está en ellos (origen de una skill, definición de un MCP desactivado en Claude, etc.).
2. **Planificar.** Un servicio construye un `PlanningFs` (vista virtual del disco con *overlay* en memoria) y llama a los adaptadores (`planInstall`, `planSetEnabled`, …). Cada adaptador "escribe" sobre el overlay. Varias operaciones sobre el mismo fichero se componen naturalmente. Resultado: un `ChangePlan` con, por fichero, `before`/`after`, el hash de `before` (precondición) y diagnósticos.
3. **Revisar.** La API devuelve el plan con diffs **redactados** (secretos enmascarados). La UI lo muestra; el usuario confirma.
4. **Aplicar.** `ApplyEngine`: (a) comprueba que cada fichero sigue teniendo el hash de `before` — si no, `PLAN_STALE` y se re-planifica; (b) crea un **backup** de todos los ficheros afectados; (c) escribe cada fichero con escritura atómica (temp + `rename`, preservando permisos), crea/elimina symlinks; (d) si algo falla, revierte desde el backup; (e) registra el resultado.

Los planes viven en memoria del servidor con TTL (10 min) e id opaco; aplicar un plan es idempotente-seguro (un plan aplicado no se puede re-aplicar).

## 5. Almacenamiento de Agent Hub

```
$AGENT_HUB_HOME (por defecto ~/.agent-hub, permisos 0700)
├── registry.json          # estado canónico: skills gestionadas, servidores MCP, preferencias (0600)
├── skills/<name>/         # copia canónica de cada skill gestionada (instalación "copia")
├── backups/<id>/          # snapshot por aplicación: manifest.json + ficheros (0600)
└── logs/agent-hub.log     # sin secretos
```

En modo sandbox (`--home <dir>`), `HOME`, `AGENT_HUB_HOME`, `CLAUDE_CONFIG_DIR` y `CODEX_HOME` se derivan de `<dir>` y el `PathGuard` rechaza cualquier escritura fuera de `<dir>`.

## 6. Estrategia por harness

### 6.1 Skills

| Acción | Claude Code | Codex |
|---|---|---|
| Instalar (gestionada) | symlink `~/.claude/skills/<name>` → `~/.agent-hub/skills/<name>` (o → directorio local en modo "enlace") | symlink `~/.agents/skills/<name>` → mismo destino |
| Desactivar | `skillOverrides.<name> = "off"` en `~/.claude/settings.json` | `[[skills.config]] path = ".../SKILL.md"`, `enabled = false` en `config.toml` |
| Reactivar | eliminar la clave de `skillOverrides` | eliminar esa entrada `[[skills.config]]` |
| Desinstalar | eliminar symlink + limpiar override | eliminar symlink + limpiar entrada |
| Skills externas (no gestionadas) | listar; activar/desactivar con el mismo mecanismo; **nunca** borrar ni sobrescribir | ídem; `~/.codex/skills` heredado = sólo lectura |

Por qué así: (1) desactivar con el mecanismo nativo es reversible y no mueve ficheros del usuario; (2) funciona igual para skills gestionadas y externas; (3) los symlinks al store hacen que actualizar una skill sea actualizar un único directorio. Si el destino ya existe con otro contenido → conflicto, nunca sobrescritura. En plataformas sin symlinks (Windows, fuera del MVP) el adaptador podrá usar copia.

### 6.2 MCP

El registro canónico guarda cada servidor (`McpServer`) con su asignación por harness. Los adaptadores traducen según la tabla de [harness-formats.md §3](research/harness-formats.md#3-traducción-canónica--nativa-mcp):

- **Claude Code** (`~/.claude.json` → `mcpServers`, ámbito user): activar = insertar/actualizar la entrada; desactivar = eliminarla (la definición sigue en el registro).
- **Codex** (`config.toml` → `[mcp_servers.<id>]`): `enabled = true|false`.
- **Merge, no reemplazo**: al actualizar una entrada existente se preservan los campos nativos que el modelo canónico no conoce.
- **Import**: los servidores existentes en los harnesses aparecen como "no gestionados"; importarlos los añade al registro (fusionando los de igual nombre y definición equivalente; si difieren → conflicto visible).

## 7. Seguridad

| Amenaza | Mitigación |
|---|---|
| Otra web del navegador llama a la API local (CSRF / DNS rebinding) | Escucha sólo en `127.0.0.1`; token aleatorio por arranque (inyectado en el HTML servido, enviado en `X-Agent-Hub-Token`); rechazo si `Host` no es `127.0.0.1:<port>`/`localhost:<port>`; rechazo de `Origin` ajeno; sin CORS. |
| Filtración de secretos (env, headers) | Detección (nombres tipo `*_TOKEN`, `*_KEY`, `SECRET`, `PASSWORD`, `Authorization` y patrones de valor) → enmascarado en DTOs, diffs y logs; la UI edita secretos como "mantener / reemplazar"; se recomienda `fromEnv`. `registry.json` y backups con `0600`. |
| Corromper la configuración del usuario | Ediciones quirúrgicas, precondición por hash, backup previo, escritura atómica, rollback, tests de preservación. |
| Escrituras fuera de lugar | `PathGuard`: raíces permitidas por adaptador + `neverTouch` (credenciales, historiales, sesiones). |
| Contenido malicioso en skills de GitHub | Agent Hub nunca ejecuta scripts de skills; muestra el contenido y un aviso antes de instalar; validación de nombres (sin `..`, `/`, control) y de rutas al extraer. |
| Ejecución de servidores MCP | Fuera del MVP: Agent Hub no arranca servidores MCP. |
| Clobbering de `~/.claude.json` por Claude Code en ejecución | Re-lectura y comprobación de hash inmediatamente antes de escribir; edición mínima; aviso en la UI si se detecta un proceso de Claude Code activo (P2). |

## 8. Estrategia de testing e integración

| Nivel | Herramienta | Qué cubre | Dónde |
|---|---|---|---|
| Unitario | Vitest | Parsers, mapeos canónico↔nativo, redacción, PathGuard, PlanningFs | junto al código (`*.test.ts`) |
| Golden / preservación | Vitest + fixtures de `testkit` | Entrada nativa real → plan → salida esperada byte a byte; comentarios TOML, claves desconocidas, indentación y orden preservados | `packages/*/test/golden/` |
| **Contrato de adaptador** | `runAdapterContractSuite(adapter)` exportada por `core/testing` | Todo adaptador: idempotencia de toggles, round-trip upsert→list, `remove` no toca otras entradas, ninguna escritura fuera de sus raíces, no toca `neverTouch` | cada `adapter-*` la ejecuta |
| Integración del core | Vitest + `createSandbox()` en disco temporal | Servicio → plan → apply → ficheros reales; backup/restore round-trip; `PLAN_STALE` | `packages/core/test/integration/` |
| API | `app.request()` de Hono + sandbox | Rutas, códigos de error, seguridad (token/Host/Origin), redacción | `apps/server/test/` |
| UI | Vitest + Testing Library + MSW (handlers desde `contracts`) | Componentes y vistas sin servidor | `apps/web/src/**/*.test.tsx` |
| E2E | Playwright contra `agent-hub --home <sandbox>` | Historias H1–H5 del PRD | `e2e/` |
| Humo con harnesses reales (opt-in, no CI) | script | `claude mcp list` / `codex mcp list` sobre el sandbox para confirmar que los harnesses aceptan lo que escribimos | `scripts/smoke/` |

Reglas transversales:
- **Ningún test toca el HOME real.** Todo el código recibe un `Environment` explícito; está prohibido `os.homedir()`/`process.env.HOME` fuera de `core/environment` (regla de lint). El `globalSetup` de Vitest apunta `HOME` a un directorio temporal como red de seguridad.
- CI (GitHub Actions) en cada PR: `pnpm install --frozen-lockfile`, `biome check`, `tsc -b`, `vitest run`, build de `web`; matriz ubuntu + macOS. E2E en PRs que tocan `apps/` y en `main`.
- Integración: *squash merge* a `main` tras CI verde y revisión aprobada; `main` siempre desplegable.

## 9. Decisiones de arquitectura (ADR)

| ADR | Decisión | Alternativas descartadas |
|---|---|---|
| 001 | App web local Node + React en monorepo pnpm; escritorio como extensión. | Tauri/Electron desde el inicio. |
| 002 | Flujo único observar → planificar → revisar → aplicar con `PlanningFs` y `ApplyEngine`; los adaptadores son planificadores puros. | Adaptadores que escriben directamente (no previsualizable, difícil de testear). |
| 003 | Los ficheros nativos son la verdad del estado actual; el registro guarda sólo metadatos y definiciones canónicas. Gestión **incremental** sobre lo existente, sin "takeover". | Modelo *desired-state* completo tipo Canonfig (sobrescribe la configuración del usuario). |
| 004 | No depender de Canonfig ni envolver su CLI; portar ideas (y, con atribución MIT, fragmentos puntuales). Leer el lock de `vercel-labs/skills` y usar reglas de descubrimiento compatibles; no escribir su lock. | Canonfig como dependencia; `skills` como motor de instalación (queda como spike). |
| 005 | Skills: instalación por symlink a store/directorio local; activación con mecanismos nativos (`skillOverrides`, `[[skills.config]]`). | Mover directorios a una "papelera" para desactivar. |
| 006 | MCP en Claude Code (ámbito user): desactivar = retirar entrada, conservando la definición en el registro. | `disabledMcpServers` por proyecto (no es global). |
| 007 | Ediciones JSON con `jsonc-parser`; TOML con editor que preserve comentarios (spike para elegir librería). | Reserializar el fichero completo. |
| 008 | Secretos: referencias `fromEnv` recomendadas; literales permitidos, enmascarados y almacenados con `0600`. Llavero del SO como extensión. | Prohibir literales (demasiado restrictivo para P2). |
| 009 | Sólo ámbito de usuario en el MVP. | Proyecto + usuario desde el inicio. |

Nuevas decisiones se documentan como `docs/adr/NNNN-titulo.md` (plantilla en `docs/adr/0000-template.md`) y se enlazan aquí.

## 10. Riesgos técnicos

| # | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| R1 | Editar TOML preservando comentarios y tablas complejas (`[projects."…"]`, arrays de tablas) | Media | Alto | Spike con fixtures reales antes de los adaptadores Codex; fallback: *splicing* de texto por rango de tabla con parser que da posiciones. |
| R2 | Formatos de los harnesses cambian rápido (Codex 0.166, Claude 2.1.x); varios datos son [R] | Alta | Medio | Issue de verificación con harnesses reales; adaptadores con `verifiedAgainst` y enlaces a docs; diagnósticos en lugar de fallos. |
| R3 | `~/.claude.json` se reescribe por Claude Code en ejecución (lost update) | Media | Alto | Precondición por hash + re-lectura justo antes de escribir; edición mínima; aviso de proceso activo. |
| R4 | `~/.agents/skills` es compartido por otros agentes | Media | Bajo | Documentarlo en la UI; desactivar en Codex vía config (no borrando). |
| R5 | Semántica exacta de `skillOverrides` y `[[skills.config]]` no verificada literalmente | Media | Medio | Verificación temprana (issue específica) antes de cerrar los adaptadores. |
| R6 | Fuga de secretos por diffs, logs o backups | Baja | Alto | Redacción centralizada + tests específicos de no-fuga en API y diffs. |
| R7 | Superficie de ataque del servidor local | Baja | Alto | Token + Host/Origin + bind local + tests de seguridad del API. |
| R8 | Conflictos de merge entre agentes en ficheros compartidos (lockfile, barrels, rutas) | Alta | Medio | Andamiaje que crea de antemano todos los módulos y puntos de registro; reglas en `AGENTS.md`; un propietario por directorio. |
| R9 | Rate limit / repos privados de GitHub | Media | Bajo | Clonado con `git` del sistema (usa las credenciales del usuario); API anónima sólo para comprobar actualizaciones, con `GITHUB_TOKEN`/`gh` si existen. |
