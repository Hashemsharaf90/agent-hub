===ISSUE 1
title: chore(infra): Andamiaje del monorepo (pnpm, TypeScript, Biome, Vitest, esqueleto de paquetes)
labels: type:chore, area:infra, priority:P0, complexity:M, wave:0
milestone: M0 · Fundaciones
deps:
---
## Objetivo
Crear la estructura del monorepo con todos los paquetes y puntos de registro vacíos, para que las siguientes issues puedan trabajar en paralelo sin tocar ficheros compartidos.

## Contexto
Ver `docs/ARCHITECTURE.md §3` (módulos) y `AGENTS.md` (mapa del repositorio). Riesgo R8: conflictos en ficheros compartidos. Esta issue los crea **una sola vez** para que el resto solo añada líneas.

## Alcance
- `pnpm-workspace.yaml`, `package.json` raíz (scripts `check`, `lint`, `typecheck`, `test`, `build`, `dev`), `.nvmrc` (22), `.npmrc`.
- `tsconfig.base.json` (strict, ESM, `moduleResolution: bundler`/`nodenext` según paquete) y project references (`tsc -b`).
- `biome.json` (formato + lint), incluida una regla/`noRestrictedImports` o script equivalente que prohíba `os.homedir` y `process.env` fuera de `packages/core/src/environment/`.
- `vitest.workspace.ts` + `globalSetup` que fija `HOME` a un directorio temporal.
- Paquetes vacíos que compilan: `packages/{contracts,config-io,core,adapter-claude-code,adapter-codex,testkit}`, `apps/{server,web}` con `package.json` (`@agent-hub/<name>`), `tsconfig.json`, `src/index.ts`, y un test trivial cada uno.
- En `packages/core/src/`: carpetas con `index.ts` vacío para cada módulo: `environment/`, `planning/`, `apply/`, `backup/`, `registry/`, `skills/`, `sources/`, `secrets/`, `adapters/`, `services/`, `testing/` (subpath export `@agent-hub/core/testing`).
- Puntos de registro vacíos: `apps/server/src/adapters.ts`, `apps/server/src/routes/index.ts`, `apps/web/src/routes.tsx` (este último puede ser un placeholder; el shell lo completa en #30).
- `apps/web`: plantilla Vite + React 19 + TS mínima que arranca.

## Fuera de alcance
CI (#2), lógica de cualquier módulo, dependencias de dominio (zod, hono…) salvo las imprescindibles para que compile.

## Dependencias
Ninguna. Bloquea a casi todas.

## Interfaces y archivos relevantes
Todo el árbol inicial. Respeta los nombres de paquetes y la dirección de dependencias de `docs/ARCHITECTURE.md §3`.

## Requisitos de implementación
- Node ≥ 22, pnpm 10. `type: module` en todos los paquetes.
- Dependencias entre paquetes con `workspace:*` y solo en la dirección permitida.
- `pnpm check` = `biome check . && tsc -b && vitest run`.

## Criterios de aceptación
- [ ] `pnpm install && pnpm check` pasa en limpio.
- [ ] `pnpm -F @agent-hub/web dev` arranca una página "Agent Hub".
- [ ] Existe cada carpeta de módulo listada con su `index.ts`.
- [ ] Usar `os.homedir()` en un fichero fuera de `core/src/environment/` hace fallar `pnpm lint` (demostrado en la PR).
- [ ] El `globalSetup` de Vitest apunta `HOME` a un tmpdir.

## Requisitos de testing
Un test trivial por paquete; un test que compruebe que `process.env.HOME` dentro de Vitest no es el HOME real.

===ISSUE 2
title: ci: Workflow de GitHub Actions (lint, typecheck, test, build)
labels: type:chore, area:infra, priority:P0, complexity:S, wave:1, good first issue, reserved:human
milestone: M0 · Fundaciones
deps: 1
---
## Objetivo
Ejecutar automáticamente `pnpm check` y el build en cada PR y en `main`.

## Contexto
`docs/ARCHITECTURE.md §8` (CI). El protocolo de integración (`docs/ORCHESTRATION.md §5.9`) exige CI verde antes de integrar.

## Alcance
- `.github/workflows/ci.yml`: disparadores `pull_request` y `push` a `main`; matriz `ubuntu-latest` y `macos-latest`; Node 22; `pnpm/action-setup`; caché de pnpm; `pnpm install --frozen-lockfile`; `pnpm check`; `pnpm build`.
- `concurrency` para cancelar ejecuciones obsoletas de la misma rama.
- Badge de CI en `README.md`.

## Fuera de alcance
E2E con Playwright (#41), publicación/release (#44).

## Dependencias
Depende de: #1.

## Interfaces y archivos relevantes
`.github/workflows/ci.yml`, `README.md` (solo la línea del badge).

## Requisitos de implementación
Acciones fijadas a versión mayor (`@v4`). Sin secretos.

## Criterios de aceptación
- [ ] El workflow se ejecuta en la propia PR y pasa en ambos SO.
- [ ] Un fallo de lint o test hace fallar el job.
- [ ] La caché de pnpm funciona (segunda ejecución más rápida).

## Requisitos de testing
Demostrar en la PR un run verde (enlace).

===ISSUE 3
title: feat(contracts): Modelo de dominio y esquemas zod
labels: type:feature, area:contracts, priority:P0, complexity:M, wave:1
milestone: M0 · Fundaciones
deps: 1
---
## Objetivo
Implementar en `packages/contracts` los esquemas zod y tipos del dominio definidos en `docs/INTERFACES.md §1`, que serán la fuente de verdad ejecutable para todos los paquetes.

## Contexto
`docs/INTERFACES.md §1` es normativo. `web` importa estos tipos, así que el paquete debe ser apto para navegador.

## Alcance
- Esquemas zod + tipos inferidos para: `HarnessId`, `Diagnostic`, `ErrorCode`, `ApiError`, `HarnessInfo`, `HarnessCapabilities`, `SkillManifest`, `SkillSource`, `ManagedSkill`, `HarnessSkillState`, `SkillPresence`, `CatalogSkill`, `DiscoveredSkill`, `SecretValue`, `McpTransport`, `McpServer`, `ManagedMcpServer`, `McpPresence`, `CatalogMcpServer`, `FileChange`, `PlannedOperation`, `ChangePlan`, `ApplyResult`, `BackupSummary`.
- Validadores de nombre: `SKILL_NAME_RE` (`^[a-z0-9][a-z0-9._-]{0,63}$`) y `MCP_NAME_RE` (`^[A-Za-z0-9_-]{1,64}$`).
- Clase `AgentHubError` (con `code: ErrorCode`, `details?`, `diagnostics?`).
- Organización: `src/model/*.ts` por dominio + `src/index.ts`.

## Fuera de alcance
DTOs del API HTTP y cliente (#4). Lógica de redacción (#13).

## Dependencias
Depende de: #1.

## Interfaces y archivos relevantes
`packages/contracts/src/model/**`, `packages/contracts/src/errors.ts`, `packages/contracts/src/index.ts`, `packages/contracts/package.json` (añadir `zod`).

## Requisitos de implementación
- Sin dependencias de Node (`fs`, `path`…). Solo `zod`.
- Los tipos TS se derivan de los esquemas (`z.infer`), no se duplican.
- Si detectas una incoherencia en `INTERFACES.md`, coméntalo en la issue antes de desviarte.

## Criterios de aceptación
- [ ] Todos los tipos de `INTERFACES.md §1` existen y coinciden en nombre y forma.
- [ ] `pnpm -F @agent-hub/contracts build` produce ESM sin imports de Node.
- [ ] Ejemplos válidos e inválidos de cada esquema cubiertos por tests.

## Requisitos de testing
Tests unitarios de parseo por esquema (válido/ inválido), incluidos los regex de nombres.

===ISSUE 4
title: feat(contracts): Contrato del API HTTP, cliente tipado y fixtures
labels: type:feature, area:contracts, priority:P0, complexity:M, wave:2
milestone: M0 · Fundaciones
deps: 3
---
## Objetivo
Definir el contrato del API (`docs/INTERFACES.md §2`) como código: esquemas de petición/respuesta por ruta, un cliente HTTP tipado y fixtures de ejemplo, para que servidor y web se desarrollen en paralelo.

## Contexto
La web se construye contra mocks MSW (#31) antes de que exista el servidor; ambos deben compartir exactamente estos esquemas.

## Alcance
- `src/api/routes.ts`: tabla de rutas `{ method, path, request?, response }` con esquemas zod (incluye `McpServerInput` con `{ keep: true }`).
- `src/api/client.ts`: `createApiClient({ baseUrl, token, fetch? })` con un método tipado por ruta; envía `X-Agent-Hub-Token`; convierte respuestas de error a `AgentHubError`.
- `src/fixtures/*.ts`: objetos de ejemplo **válidos** para cada respuesta (dos harnesses, ~8 skills en estados variados, ~4 servidores MCP con un secreto redactado, un plan con diffs, dos backups).

## Fuera de alcance
Implementación del servidor (#26–#29) y handlers MSW (#31).

## Dependencias
Depende de: #3.

## Interfaces y archivos relevantes
`packages/contracts/src/api/**`, `packages/contracts/src/fixtures/**`, export en `packages/contracts/src/index.ts` (solo añadir líneas).

## Requisitos de implementación
Apto para navegador. Las fixtures pasan su esquema (verificado en test). Sin secretos reales en fixtures.

## Criterios de aceptación
- [ ] Todas las rutas de `INTERFACES.md §2` están en la tabla con esquemas.
- [ ] El cliente tiene un método por ruta con tipos inferidos.
- [ ] Cada fixture valida contra su esquema.

## Requisitos de testing
Tests del cliente con un `fetch` falso: cabecera de token, parseo de éxito, mapeo de `ApiError` a `AgentHubError`. Test de validez de fixtures.

===ISSUE 5
title: feat(core): Environment, PathGuard y PlanningFs (fs virtual con overlay)
labels: type:feature, area:core, priority:P0, complexity:M, wave:2
milestone: M0 · Fundaciones
deps: 3
---
## Objetivo
Implementar la base del flujo "planificar antes de escribir": el `Environment` inyectable, el `PathGuard` y el `PlanningFs` que acumula cambios en memoria y produce `FileChange[]`.

## Contexto
`docs/ARCHITECTURE.md §4` (observar → planificar → revisar → aplicar) y `docs/INTERFACES.md §3` (`Environment`, `PathGuard`, `PlanningFs`). ADR-002.

## Alcance
- `createEnvironment(opts)`: resuelve `homeDir`, `agentHubHome` (`AGENT_HUB_HOME` o `~/.agent-hub`), `sandbox`, `which`, `exec` (con timeout). Único lugar autorizado a leer `os.homedir()`/`process.env`.
- `createPathGuard({ writableRoots, neverTouch, sandboxRoot? })` con `assertWritable`/`isWritable` (resolviendo `..` y symlinks del directorio padre).
- `createPlanningFs(env, guard)`: lecturas del disco real vistas a través del overlay; operaciones `writeText`, `symlink`, `remove`, `copyDir`, `removeDir`; `changes()` devuelve un `FileChange` por ruta con `beforeHash` (sha256) y `before`/`after` para texto.
- `createMemoryPlanningFs(initial)` para tests.

## Fuera de alcance
Escribir en disco (#11), backups (#10), redacción de diffs (#13).

## Dependencias
Depende de: #3.

## Interfaces y archivos relevantes
`packages/core/src/environment/**`, `packages/core/src/planning/**`.

## Requisitos de implementación
- Varias escrituras a la misma ruta se componen (último estado gana; `before` siempre es el disco real).
- Escribir y luego borrar un fichero inexistente → sin cambio.
- Toda operación de escritura pasa por `guard.assertWritable` (error `PATH_FORBIDDEN`).

## Criterios de aceptación
- [ ] API idéntica a `INTERFACES.md §3`.
- [ ] `PlanningFs` nunca modifica el disco (verificado en test con snapshot del árbol).
- [ ] `PathGuard` rechaza rutas fuera de raíces, `..`, y rutas `neverTouch`.
- [ ] En modo sandbox, nada fuera de `homeDir` es escribible.

## Requisitos de testing
Unitarios con disco temporal y con la versión en memoria; casos de composición de operaciones, symlinks y rechazo del guard.

===ISSUE 6
title: feat(core): Interfaz HarnessAdapter, AdapterRegistry y suite de contrato
labels: type:feature, area:core, priority:P0, complexity:M, wave:3
milestone: M0 · Fundaciones
deps: 3, 5, 7
---
## Objetivo
Definir en código la interfaz común de adaptadores, el registro de adaptadores y una suite de tests reutilizable que todo adaptador debe pasar.

## Contexto
`docs/INTERFACES.md §3` (`HarnessAdapter`, `AdapterContext`, `HarnessPaths`, `AdapterRegistry`, `runAdapterContractSuite`) y §6 (puntos de extensión). Inspirado en el contrato de Canonfig (adaptadores puros).

## Alcance
- Tipos `HarnessAdapter`, `AdapterContext`, `HarnessPaths` en `core/src/adapters/`.
- `createAdapterRegistry()`.
- `createAdapterContext(env, adapter, fs)` que crea el `PathGuard` a partir de `resolvePaths()`.
- `runAdapterContractSuite(makeAdapter, fixtures)` exportada en `@agent-hub/core/testing`, con al menos estos casos genéricos: detect sobre HOME vacío no lanza; `skills.list`/`mcp.list` sobre HOME vacío → `[]`; `planSetEnabled` es idempotente; `mcp.planUpsert` + `list` devuelve un servidor equivalente (round-trip); `planRemove` no altera otras entradas; ningún cambio fuera de `writableRoots`; ningún cambio en `neverTouch`.
- Un **adaptador falso** (`fake-harness`) en `core/src/testing/` que pase la suite, como ejemplo y para tests de servicios.

## Fuera de alcance
Adaptadores reales (#14–#17).

## Dependencias
Depende de: #3, #5, #7.

## Interfaces y archivos relevantes
`packages/core/src/adapters/**`, `packages/core/src/testing/**`.

## Requisitos de implementación
La suite se parametriza con fixtures de `@agent-hub/testkit` y usa `createSandbox()`.

## Criterios de aceptación
- [ ] La interfaz coincide con `INTERFACES.md §3`.
- [ ] El adaptador falso pasa la suite.
- [ ] Documentación breve en `packages/core/src/adapters/README.md` sobre cómo escribir un adaptador.

## Requisitos de testing
La propia suite ejecutada contra el adaptador falso; un test que demuestre que un adaptador "malicioso" (escribe fuera de raíces) hace fallar la suite.

===ISSUE 7
title: feat(testkit): Sandbox de HOME y fixtures realistas de Claude Code y Codex
labels: type:feature, area:testkit, priority:P0, complexity:M, wave:1
milestone: M0 · Fundaciones
deps: 1
---
## Objetivo
Proporcionar a todos los paquetes un HOME simulado y fixtures realistas para que ningún test ni desarrollo toque configuraciones reales.

## Contexto
`docs/INTERFACES.md §5`; `docs/research/harness-formats.md` (formatos). Principio "directorios de configuración simulados".

## Alcance
- `createSandbox(fixture?)` → `{ home, envVars, cleanup, read, tree }` (tmpdir; `envVars` incluye `HOME` y `AGENT_HUB_HOME`).
- Fixtures (`SandboxFixture`): `emptyHome`, `claudeOnly`, `codexOnly`, `populatedHome`, `withComments`.
  - `populatedHome`: `~/.claude/settings.json` con claves varias; `~/.claude.json` grande con claves de estado ficticias, `projects{}` y `mcpServers` (stdio y http); `~/.claude/skills/` con una skill normal y otra symlink; `~/.codex/config.toml` con `[projects."…"]`, `[plugins."…"]`, `[mcp_servers.x]` + `[mcp_servers.x.env]`, comentarios; `~/.agents/skills/` con 2 skills; `~/.codex/skills/.system/`; `~/.agents/.skill-lock.json` v3; ficheros `neverTouch` señuelo (`~/.codex/auth.json`, `~/.claude/.credentials.json`) con contenido ficticio.
- `fakeBinaries(map)` → `{ which, exec }` que simulan `claude --version` / `codex --version`.
- Script `pnpm sandbox:create [dir] [fixture]` para desarrollo manual.

## Fuera de alcance
Dependencia de `@agent-hub/core` (testkit no la importa). Tests de adaptadores.

## Dependencias
Depende de: #1.

## Interfaces y archivos relevantes
`packages/testkit/**`.

## Requisitos de implementación
Fixtures basadas en la **forma** real de los ficheros (ver research), con datos totalmente ficticios. Ningún secreto real; usar valores obviamente falsos (`sk-test-FAKE…`).

## Criterios de aceptación
- [ ] `createSandbox(fixtures.populatedHome)` crea el árbol completo, symlinks incluidos, y `cleanup()` lo elimina.
- [ ] Los ficheros JSON/TOML de las fixtures son válidos (parseables).
- [ ] `pnpm sandbox:create .sandbox populatedHome` funciona.

## Requisitos de testing
Tests que validan cada fixture (parseo JSON/TOML, symlinks resueltos, `cleanup`).

===ISSUE 8
title: feat(config-io): Edición JSON preservando formato y escritura atómica
labels: type:feature, area:config-io, priority:P0, complexity:M, wave:1
milestone: M0 · Fundaciones
deps: 1
---
## Objetivo
Ofrecer utilidades para modificar claves concretas de ficheros JSON (`~/.claude.json`, `~/.claude/settings.json`, `registry.json`) sin reserializar el fichero, y escribir ficheros de forma atómica.

## Contexto
ADR-007; `docs/research/harness-formats.md §1`. `~/.claude.json` es grande y lo reescribe Claude Code: la edición debe ser mínima.

## Alcance
- `editJson(text, edits: Array<{ path: (string|number)[]; value: unknown | undefined }>, opts?)` → nuevo texto (usando `jsonc-parser` `modify` + `applyEdits`), detectando la indentación existente; `value: undefined` elimina la clave.
- `readJsonPath(text, path)` y `parseJsonStrict(text)` con errores `Diagnostic`.
- `atomicWrite(path, content, { mode? })`: escribe en temporal del mismo directorio, `fsync`, `rename`; preserva modo/permisos del fichero existente; crea directorios padre.
- `contentHash(text|Buffer)` (sha256 hex).

## Fuera de alcance
TOML (#9). Lógica de harnesses.

## Dependencias
Depende de: #1.

## Interfaces y archivos relevantes
`packages/config-io/src/json/**`, `packages/config-io/src/fs/**`, `packages/config-io/src/index.ts`.

## Requisitos de implementación
Fichero vacío o inexistente → se trata como `{}`. Si el JSON es inválido, nunca se escribe; se devuelve un `Diagnostic`.

## Criterios de aceptación
- [ ] Editar una clave anidada en un JSON de 2000 líneas cambia solo las líneas afectadas (diff mínimo, demostrado en test golden).
- [ ] Se preservan orden de claves, indentación (2/4 espacios/tab) y salto de línea final.
- [ ] Claves con caracteres especiales (rutas como claves en `projects`) funcionan.
- [ ] `atomicWrite` preserva permisos `0600`.

## Requisitos de testing
Golden tests con fixtures grandes; tests de eliminación; test de atomicidad (fallo simulado antes del rename no deja el fichero a medias).

===ISSUE 9
title: spike+feat(config-io): Edición TOML preservando comentarios y formato
labels: type:spike, area:config-io, priority:P0, complexity:L, wave:1
milestone: M0 · Fundaciones
deps: 1
---
## Objetivo
Resolver el riesgo técnico R1: poder insertar, modificar y eliminar tablas `[mcp_servers.<id>]` y entradas `[[skills.config]]` en `~/.codex/config.toml` preservando comentarios, orden y el resto del fichero byte a byte.

## Contexto
ADR-007; `docs/research/reuse-evaluation.md §3`. La configuración real de Codex contiene muchas tablas `[projects."<ruta>"]`, `[plugins."…"]`, subtablas `[mcp_servers.x.env]` y comentarios. `smol-toml` pierde comentarios al reserializar.

## Alcance
1. **Spike (máx. 1 día)**: evaluar `@decimalturn/toml-patch` frente a *splicing* propio (parser con posiciones + reemplazo de rangos de texto por tabla). Documentar la decisión en `docs/adr/0010-toml-editing.md`.
2. Implementar con la opción elegida:
   - `parseToml(text)` (validación con `smol-toml`) con `Diagnostic` en error.
   - `editToml(text, ops)` con operaciones: `setTable(path, object)` (crea o reemplaza una tabla y sus subtablas), `mergeTable(path, object)` (actualiza claves preservando las demás), `deleteTable(path)`, `setKey(path, value)`, `appendArrayTable(path, object)`, `removeArrayTableWhere(path, predicate)`.

## Fuera de alcance
Semántica de Codex (qué claves escribir) → adaptadores #16/#17.

## Dependencias
Depende de: #1.

## Interfaces y archivos relevantes
`packages/config-io/src/toml/**`, `docs/adr/0010-toml-editing.md`, export en `packages/config-io/src/index.ts` (solo añadir).

## Requisitos de implementación
Ninguna operación altera bytes fuera de la tabla afectada. Claves con puntos/espacios/comillas (`projects."/ruta con espacios"`) correctamente citadas.

## Criterios de aceptación
- [ ] ADR con comparación (preservación, tamaño, mantenimiento, licencia).
- [ ] Sobre la fixture `withComments`: añadir/eliminar un `[mcp_servers.x]` con subtabla `env` deja intacto el resto (diff mínimo, golden).
- [ ] Añadir y luego eliminar una entrada `[[skills.config]]` devuelve el fichero original exacto.
- [ ] El resultado siempre vuelve a parsear con `smol-toml`.

## Requisitos de testing
Golden tests con fixtures reales anonimizadas; tests de round-trip (op + op inversa = identidad); property tests opcionales.

===ISSUE 10
title: feat(core): Servicio de backups (snapshot, listar, restaurar, retención)
labels: type:feature, area:core, priority:P0, complexity:M, wave:3
milestone: M0 · Fundaciones
deps: 5
---
## Objetivo
Crear copias de seguridad de los ficheros afectados antes de cada aplicación y permitir planificar su restauración.

## Contexto
`docs/INTERFACES.md §3` (`BackupService`), `docs/ARCHITECTURE.md §5` (layout `~/.agent-hub/backups/`). PRD F11.

## Alcance
- `snapshot(paths, meta)`: copia ficheros (y registra symlinks y ausencias) en `backups/<id>/` con `manifest.json` (`BackupSummary` + hashes). Directorio `0700`, ficheros `0600`.
- `list()`, `get(id)`.
- `planRestore(id, fs)`: sobre un `PlanningFs`, recrea el estado del snapshot (reescribe ficheros, recrea/elimina symlinks, elimina ficheros que no existían).
- `prune({ keep })` (por defecto 20) sin borrar nunca el primer snapshot (estado original del usuario).

## Fuera de alcance
UI (#39), rutas (#29), aplicar (#11).

## Dependencias
Depende de: #5.

## Interfaces y archivos relevantes
`packages/core/src/backup/**`.

## Requisitos de implementación
Los backups pueden contener secretos: nunca se exponen salvo como diff redactado. Ids ordenables por fecha.

## Criterios de aceptación
- [ ] Round-trip: snapshot → modificar ficheros → `planRestore` + aplicar el plan (mediante un writer de test) → árbol idéntico al original (incluidos symlinks y ficheros inexistentes).
- [ ] Permisos `0700/0600` verificados.
- [ ] `prune` conserva el primer snapshot.

## Requisitos de testing
Integración con `createSandbox()`.

===ISSUE 11
title: feat(core): ApplyEngine y PlanStore (aplicación atómica con precondición, backup y rollback)
labels: type:feature, area:core, priority:P0, complexity:M, wave:4
milestone: M0 · Fundaciones
deps: 5, 8, 10
---
## Objetivo
Aplicar un `ChangePlan` de forma segura: comprobar que nada cambió desde la planificación, hacer backup, escribir atómicamente y revertir si algo falla. Gestionar planes pendientes con TTL.

## Contexto
`docs/ARCHITECTURE.md §4` paso 4; `docs/INTERFACES.md §3` (`ApplyEngine`, `PlanStore`).

## Alcance
- `createPlanStore({ ttlMs })`: `create`, `get` (`NOT_FOUND`/`PLAN_EXPIRED`), `markApplied` (un plan aplicado no se reaplica → `CONFLICT`). Calcula `blocking`.
- `createApplyEngine({ env, guard, backups })`:
  1. Re-lee cada ruta y compara `beforeHash` → `PLAN_STALE` con la lista de ficheros cambiados.
  2. `backups.snapshot(paths, { reason, planId })`.
  3. Aplica cada `FileChange` (`atomicWrite`, symlink, unlink, copy-dir, remove-dir, mkdir) pasando por `guard`.
  4. Ante cualquier error, restaura desde el snapshot y relanza.
- Rechaza aplicar planes `blocking`.

## Fuera de alcance
Construcción de planes (servicios), rutas HTTP.

## Dependencias
Depende de: #5, #8, #10.

## Interfaces y archivos relevantes
`packages/core/src/apply/**`.

## Requisitos de implementación
Orden de aplicación determinista (directorios antes que su contenido; borrados de symlink antes de crear otro en la misma ruta). Logging sin contenido de ficheros.

## Criterios de aceptación
- [ ] Un plan se aplica y el disco coincide con los `after`.
- [ ] Si un fichero cambia entre plan y apply → `PLAN_STALE` y el disco no se toca.
- [ ] Fallo simulado a mitad → rollback completo (árbol idéntico al inicial).
- [ ] Un plan expirado o ya aplicado no se aplica.

## Requisitos de testing
Integración con sandbox, inyección de fallos (writer que lanza en la N-ésima operación).

===ISSUE 12
title: feat(core): Parser y validador de SKILL.md
labels: type:feature, area:core, priority:P0, complexity:S, wave:2, good first issue, reserved:human
milestone: M0 · Fundaciones
deps: 3
---
## Objetivo
Leer el frontmatter YAML de un `SKILL.md` y validarlo con las reglas comunes de Claude Code y Codex.

## Contexto
`docs/research/harness-formats.md §1.2 y §2.2`; `docs/INTERFACES.md §3` (`parseSkillMd`).

## Alcance
- `parseSkillMd(text)` → `{ manifest?, body, diagnostics }` usando `yaml`.
- Validaciones (cada una con su `Diagnostic.code`): falta frontmatter (`SKILL_NO_FRONTMATTER`), falta `name`/`description` (`SKILL_MISSING_FIELD`), nombre inválido según `SKILL_NAME_RE` o reservado (`synced`, `anthropic-skills`) (`SKILL_NAME_INVALID`), `description` > 1024 caracteres (`warning`), `SKILL.md` > 500 líneas (`warning`), YAML inválido (`SKILL_YAML_INVALID`).
- `validateSkillDirName(dirName, manifest)`: aviso si el nombre del directorio y `name` difieren.

## Fuera de alcance
Descubrimiento de skills en directorios (#20).

## Dependencias
Depende de: #3.

## Interfaces y archivos relevantes
`packages/core/src/skills/skill-md.ts` (+ test). Usa tipos de `@agent-hub/contracts`.

## Requisitos de implementación
Conserva el frontmatter completo en `manifest.frontmatter`. Admite `\r\n`.

## Criterios de aceptación
- [ ] Todos los códigos de diagnóstico anteriores cubiertos.
- [ ] Una skill real (p. ej. la fixture de testkit) se parsea sin errores.

## Requisitos de testing
Tabla de casos (válidos/inválidos) con Vitest `it.each`.

===ISSUE 13
title: feat(core): Detección y redacción de secretos
labels: type:feature, area:core, priority:P0, complexity:M, wave:2
milestone: M0 · Fundaciones
deps: 3
---
## Objetivo
Centralizar la detección y el enmascarado de secretos para que nunca lleguen en claro a la UI, los diffs o los logs.

## Contexto
`docs/ARCHITECTURE.md §7`; `docs/INTERFACES.md §3` (secretos) y §4 (reglas de redacción). Riesgo R6.

## Alcance
- `isSecretKey(key)`: `*_TOKEN`, `*_KEY`, `*SECRET*`, `*PASSWORD*`, `*_PAT`, `Authorization`, `Cookie`, `X-Api-Key`… (insensible a mayúsculas).
- `looksLikeSecret(value)`: prefijos conocidos (`sk-`, `ghp_`, `github_pat_`, `xox`, `AKIA`, `Bearer …`), alta entropía con longitud ≥ 20.
- `redactMcpServer(server)` y `redactValue(v)` → `"••••" + 4 últimos`.
- `collectSecrets(servers)` → lista de literales a redactar.
- `redactText(text, knownSecrets)` para diffs y logs.

## Fuera de alcance
Llavero del SO (#48). Aplicación en rutas (la hacen #27/#28 usando estas utilidades).

## Dependencias
Depende de: #3.

## Interfaces y archivos relevantes
`packages/core/src/secrets/**`.

## Requisitos de implementación
`{ fromEnv }` nunca se redacta. Funciones puras, sin dependencias.

## Criterios de aceptación
- [ ] Ningún secreto de la batería de pruebas aparece en la salida de `redactText` ni de `redactMcpServer`.
- [ ] Sin falsos positivos en valores comunes (`npx`, rutas, URLs sin credenciales, `true`).

## Requisitos de testing
Batería de casos positivos/negativos; test de que un diff de `~/.claude.json` con secretos queda redactado.
