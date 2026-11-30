===ISSUE 14
title: feat(adapter-claude-code): Detección y gestión de skills
labels: type:feature, area:adapter-claude-code, priority:P0, complexity:M, wave:4
milestone: M1 · Core y adaptadores
deps: 6, 7, 8, 12, 18
---
## Objetivo
Implementar para Claude Code `resolvePaths`, `detect` y la parte `skills` de `HarnessAdapter`.

## Contexto
`docs/research/harness-formats.md §1` (verificado en #18); `docs/ARCHITECTURE.md §6.1`; `docs/INTERFACES.md §3`. ADR-005.

## Alcance
- `resolvePaths(env)`: `configRoot` = `CLAUDE_CONFIG_DIR` o `~/.claude`; `skillsDir` = `<root>/skills`; `files.settings` = `<root>/settings.json`; `files.mcp` según #18 (`~/.claude.json` o `$CLAUDE_CONFIG_DIR/.claude.json`); `neverTouch` (`.credentials.json`, `projects/`, `sessions/`, `history.jsonl`, `file-history/`, `cache/`, `plugins/`, `skills/synced/`).
- `detect(env)`: binario `claude` en PATH, `claude --version` (timeout 3 s), existencia de `configRoot`, capacidades.
- `skills.list`: entradas de `skillsDir` (directorios y symlinks; ignora `synced/` y ocultos), `manifest` vía `parseSkillMd`, `state` según `skillOverrides[name] === 'off'` en settings.
- `skills.planInstall`: symlink `skillsDir/<name>` → `targetDir`; `CONFLICT` si la ruta existe y no apunta al mismo destino.
- `skills.planUninstall`: elimina el symlink (solo si es symlink; si es un directorio real → diagnóstico `SKILL_NOT_MANAGED`) y limpia `skillOverrides[name]`.
- `skills.planSetEnabled`: añade/elimina `skillOverrides[name] = "off"` con `editJson` (elimina el objeto `skillOverrides` si queda vacío y no existía antes).

## Fuera de alcance
MCP (#15). Ámbito de proyecto, plugins.

## Dependencias
Depende de: #6, #7, #8, #12, #18.

## Interfaces y archivos relevantes
`packages/adapter-claude-code/src/{paths,detect,skills}.ts`, `src/index.ts`, `test/**`.

## Requisitos de implementación
Planificador puro sobre `PlanningFs`. Preservar el resto de `settings.json`.

## Criterios de aceptación
- [ ] Pasa `runAdapterContractSuite` (parte de skills y detección).
- [ ] Desactivar y reactivar devuelve `settings.json` idéntico al original.
- [ ] Nunca planifica cambios en `neverTouch`.
- [ ] `verifiedAgainst` y `docsUrl` rellenados.

## Requisitos de testing
Contrato + golden tests con `populatedHome` y `claudeOnly`; caso de conflicto de nombre; caso `CLAUDE_CONFIG_DIR`.

===ISSUE 15
title: feat(adapter-claude-code): Gestión de servidores MCP (ámbito user en ~/.claude.json)
labels: type:feature, area:adapter-claude-code, priority:P0, complexity:M, wave:4
milestone: M1 · Core y adaptadores
deps: 6, 7, 8, 18
---
## Objetivo
Implementar la parte `mcp` del adaptador de Claude Code sobre `mcpServers` de primer nivel de `~/.claude.json`.

## Contexto
`docs/research/harness-formats.md §1.3 y §3` (tabla de traducción); ADR-006 (desactivar = retirar entrada). Riesgo R3 (fichero vivo).

## Alcance
- `mcp.list`: lee `mcpServers` → `McpPresence` (todas `enabled: true`), traduciendo a canónico: `type` ausente = stdio; `"${VAR}"` completo → `{ fromEnv: 'VAR' }`; `Authorization: "Bearer ${V}"` → `bearerTokenEnvVar`; resto de campos (`timeout`, `oauth`, `headersHelper`, `alwaysLoad`…) → `nativeExtras`. `sse`/`ws` → presencia con diagnóstico `MCP_TRANSPORT_UNSUPPORTED`, solo lectura.
- `mcp.planUpsert(server, { enabled })`: `enabled=false` ⇒ `planRemove`; si existe, **merge** preservando `nativeExtras`; si no, crea.
- `mcp.planRemove`, `mcp.planSetEnabled` (false ⇒ remove; true ⇒ necesita la definición: diagnóstico `MCP_DEFINITION_REQUIRED` si no existe).
- `capabilities.mcp = { transports: ['stdio','http'], disableInPlace: false }`.
- `cwd` no soportado → diagnóstico `warning` `MCP_FIELD_UNSUPPORTED`.

## Fuera de alcance
Ámbitos `local` y `project` (`.mcp.json`), OAuth login.

## Dependencias
Depende de: #6, #7, #8, #18.

## Interfaces y archivos relevantes
`packages/adapter-claude-code/src/mcp.ts`, `src/mcp-mapping.ts`, `test/mcp*.test.ts`. Solo añadir líneas a `src/index.ts`.

## Requisitos de implementación
Ediciones con `editJson` limitadas a `["mcpServers", name]`. Ninguna otra clave de `~/.claude.json` cambia.

## Criterios de aceptación
- [ ] Pasa la parte MCP de `runAdapterContractSuite`.
- [ ] Golden: añadir un servidor a la fixture de `~/.claude.json` solo cambia el bloque `mcpServers`.
- [ ] Round-trip canónico → nativo → canónico sin pérdida para stdio y http (con `fromEnv`).
- [ ] Campos desconocidos de una entrada existente se preservan tras un upsert.

## Requisitos de testing
Tabla de traducción completa (`harness-formats.md §3`) como tests parametrizados.

===ISSUE 16
title: feat(adapter-codex): Detección y gestión de skills
labels: type:feature, area:adapter-codex, priority:P0, complexity:M, wave:4
milestone: M1 · Core y adaptadores
deps: 6, 7, 9, 12, 18
---
## Objetivo
Implementar para Codex `resolvePaths`, `detect` y la parte `skills` de `HarnessAdapter`.

## Contexto
`docs/research/harness-formats.md §2` (verificado en #18); `docs/ARCHITECTURE.md §6.1`; ADR-005.

## Alcance
- `resolvePaths(env)`: `configRoot` = `CODEX_HOME` o `~/.codex`; `skillsDir` = `~/.agents/skills`; `extraSkillDirs` = `[{ dir: <root>/skills, readOnly: true }]`; `files.config` = `<root>/config.toml`; `neverTouch` (`auth.json`, `history.jsonl`, `log/`, `sessions/`, `*.sqlite*`, `rules/`, `memories*`).
- `detect(env)`: binario `codex`, `codex --version`, capacidades.
- `skills.list`: entradas de `skillsDir` y `extraSkillDirs` (ignorando `.system`, marcadas `readOnly`), `state` según `[[skills.config]]` (por `path` absoluto al `SKILL.md` o por `name`; gana la última coincidencia).
- `skills.planInstall`: symlink `~/.agents/skills/<name>` → `targetDir`; conflicto si existe otra cosa.
- `skills.planUninstall`: elimina symlink + entradas `[[skills.config]]` con ese `path`.
- `skills.planSetEnabled`: `false` ⇒ añade `[[skills.config]] path=… enabled=false`; `true` ⇒ elimina las entradas que la desactivan (si la desactiva una entrada por `name` no creada por nosotros → diagnóstico explicativo y se añade una entrada por `path` con `enabled=true` al final).

## Fuera de alcance
MCP (#17). Skills de repo, `/etc/codex/skills`, `[skills.bundled]`.

## Dependencias
Depende de: #6, #7, #9, #12, #18.

## Interfaces y archivos relevantes
`packages/adapter-codex/src/{paths,detect,skills}.ts`, `src/index.ts`, `test/**`.

## Requisitos de implementación
Ediciones con `editToml` de `config-io`. Aviso en `HarnessInfo.diagnostics` de que `~/.agents/skills` es compartido.

## Criterios de aceptación
- [ ] Pasa `runAdapterContractSuite` (skills y detección).
- [ ] Desactivar y reactivar devuelve `config.toml` idéntico byte a byte.
- [ ] Skills de `~/.codex/skills` se listan como `readOnly`.

## Requisitos de testing
Contrato + golden con `populatedHome`/`withComments`; caso `CODEX_HOME`.

===ISSUE 17
title: feat(adapter-codex): Gestión de servidores MCP ([mcp_servers] en config.toml)
labels: type:feature, area:adapter-codex, priority:P0, complexity:M, wave:4
milestone: M1 · Core y adaptadores
deps: 6, 7, 9, 18
---
## Objetivo
Implementar la parte `mcp` del adaptador de Codex.

## Contexto
`docs/research/harness-formats.md §2.3 y §3`. Codex permite `enabled = false`.

## Alcance
- `mcp.list`: tablas `[mcp_servers.<id>]` → `McpPresence` con `enabled` (por defecto true). Traducción: `env` literal; `env_vars` → `{ fromEnv }` mismo nombre; `http_headers`/`env_http_headers`; `bearer_token_env_var`; `cwd`. Resto (`required`, timeouts, `enabled_tools`, `disabled_tools`, `tools.*`, `oauth*`, …) → `nativeExtras`.
- `mcp.planUpsert`: merge preservando `nativeExtras`; `enabled` escrito explícitamente solo cuando es `false` (o si ya existía la clave).
- `mcp.planRemove`, `mcp.planSetEnabled` (`enabled = false/true`).
- `{ fromEnv: OTRO }` con nombre distinto en `env` → diagnóstico `error` `MCP_FIELD_UNSUPPORTED` (no expresable).
- `capabilities.mcp = { transports: ['stdio','http'], disableInPlace: true }`.

## Fuera de alcance
`codex mcp login`, perfiles, `.codex/config.toml` de proyecto.

## Dependencias
Depende de: #6, #7, #9, #18.

## Interfaces y archivos relevantes
`packages/adapter-codex/src/mcp.ts`, `src/mcp-mapping.ts`, `test/mcp*.test.ts`. Solo añadir líneas a `src/index.ts`.

## Requisitos de implementación
Las ediciones solo afectan a `mcp_servers.<id>` y sus subtablas. Nombres de tabla citados si no son *bare keys*.

## Criterios de aceptación
- [ ] Pasa la parte MCP de `runAdapterContractSuite`.
- [ ] Golden sobre `withComments`: añadir/desactivar/eliminar un servidor solo cambia su tabla.
- [ ] Round-trip canónico ↔ nativo para stdio y http.

## Requisitos de testing
Tests parametrizados con la tabla de traducción; casos de subtablas `[mcp_servers.x.env]` vs inline.

===ISSUE 18
title: spike: Verificar con harnesses reales los mecanismos nativos de activación
labels: type:spike, area:docs, priority:P0, complexity:S, wave:0
milestone: M1 · Core y adaptadores
deps:
---
## Objetivo
Confirmar experimentalmente (no solo con la documentación) los mecanismos de los que dependen los adaptadores, antes de implementarlos. Mitiga el riesgo R5.

## Contexto
`docs/research/harness-formats.md` marca como **[R]** o **[?]** varios puntos. Claude Code 2.1.332 y Codex 0.166.0 están disponibles en la máquina de referencia.

## Alcance
En un HOME sandbox (nunca el real; `HOME=/tmp/x`, `CLAUDE_CONFIG_DIR`, `CODEX_HOME`), verificar y documentar:
1. Claude Code: `skillOverrides: { "<name>": "off" }` en `settings.json` oculta la skill (comprobar con `claude -p "list your skills"` o equivalente no interactivo).
2. Claude Code: con `CLAUDE_CONFIG_DIR`, ¿dónde lee los MCP de ámbito user (`$CLAUDE_CONFIG_DIR/.claude.json` o `~/.claude.json`)? (`claude mcp list`).
3. Claude Code: symlink en `~/.claude/skills/<name>` → directorio externo funciona.
4. Codex: `[[skills.config]] path=… enabled=false` desactiva una skill de `~/.agents/skills`; ¿y `name=`?
5. Codex: ¿se siguen leyendo skills de `$CODEX_HOME/skills`? ¿Symlinks en `~/.agents/skills` funcionan?
6. Codex: `[mcp_servers.x] enabled=false` (`codex mcp list` muestra el estado) y `env_vars`.
7. Restricciones reales de nombres de servidor MCP en ambos (`codex mcp add "a.b" …`, `claude mcp add "a b" …`).

## Fuera de alcance
Código de producción. Solo documentación + scripts de verificación.

## Dependencias
Ninguna.

## Interfaces y archivos relevantes
`docs/research/harness-formats.md` (actualizar marcas [R]/[?] → [V] o corregir), `scripts/smoke/verify-mechanisms.md` (procedimiento reproducible).

## Requisitos de implementación
Nunca usar el HOME real. Anotar versiones exactas. Si algo no funciona como se esperaba, proponer el cambio de diseño en un comentario de la issue y avisar al orquestador **antes** de cerrar.

## Criterios de aceptación
- [ ] Los 7 puntos tienen resultado (✅/❌) con evidencia (comando y salida) en la PR.
- [ ] `harness-formats.md` actualizado.
- [ ] Si algún mecanismo falla, existe una issue `type:contract-change` o comentario con la alternativa.

## Requisitos de testing
Procedimiento reproducible documentado; no requiere tests automáticos.

===ISSUE 19
title: feat(core): Registro canónico y almacén de skills (~/.agent-hub)
labels: type:feature, area:core, priority:P0, complexity:M, wave:3
milestone: M1 · Core y adaptadores
deps: 5
---
## Objetivo
Persistir el estado canónico de Agent Hub (skills gestionadas y servidores MCP) y gestionar el almacén de copias de skills.

## Contexto
`docs/ARCHITECTURE.md §5`; `docs/INTERFACES.md §3` (`Registry`, `RegistryData`). ADR-003: el registro solo guarda lo que no está en los ficheros nativos.

## Alcance
- `createRegistry(env)`: `read(fs)` (vacío si no existe, migra/valida con zod de `contracts`), `write(fs, data)` (planifica la escritura de `registry.json`).
- Helpers del almacén: `storeDirFor(name)`, `planStoreSkill(fs, { name, fromDir })` (copy-dir a `~/.agent-hub/skills/<name>`), `planRemoveStoredSkill(fs, name)`, `computeTreeHash(dir)` (sha256 determinista del árbol).
- Asegurar permisos `0700` del directorio y `0600` de `registry.json` (vía metadatos del cambio).

## Fuera de alcance
Lógica de servicios (#22, #23, #25).

## Dependencias
Depende de: #5.

## Interfaces y archivos relevantes
`packages/core/src/registry/**`.

## Requisitos de implementación
`registry.json` con `version: 1`; si la versión es mayor que la soportada → error `VALIDATION` claro (no sobrescribir).

## Criterios de aceptación
- [ ] Lectura/escritura round-trip.
- [ ] `computeTreeHash` estable ante orden de lectura y sensible a cambios de contenido.
- [ ] Un `registry.json` corrupto produce un diagnóstico y no se sobrescribe.

## Requisitos de testing
Unitarios + integración con `createSandbox()`.

===ISSUE 20
title: feat(core): Fuente de skills local y descubrimiento de SKILL.md
labels: type:feature, area:core, priority:P0, complexity:M, wave:3
milestone: M1 · Core y adaptadores
deps: 12
---
## Objetivo
Inspeccionar un directorio local y descubrir las skills que contiene, con reglas compatibles con `vercel-labs/skills`.

## Contexto
`docs/research/reuse-evaluation.md §2` (reglas de descubrimiento); `docs/INTERFACES.md §3` (`SkillSourceResolver`, `discoverSkills`). PRD F3, H6.

## Alcance
- `discoverSkills(rootDir)`: `SKILL.md` raíz; contenedores `skills/`, `skills/.curated/`, `skills/.experimental/`, `skills/.system/`, `.claude/skills/`, `.agents/skills/` hasta 3 niveles; un `SKILL.md` menos profundo oculta a los más profundos; si no hay nada, búsqueda recursiva (máx. profundidad 5, ignorando `node_modules`, `.git`).
- Resolver `local`: valida que la ruta existe; staging = la propia ruta (modo `link`) o copia a tmp (modo `copy`); devuelve `DiscoveredSkill[]` con `files` (relativos, máx. 200) y diagnósticos.
- `createSkillSourceResolver({ env, github? })` que despacha por `kind` (el github se enchufa en #21).

## Fuera de alcance
GitHub (#21). Instalar (#23).

## Dependencias
Depende de: #12.

## Interfaces y archivos relevantes
`packages/core/src/sources/{discover,local,resolver}.ts`.

## Requisitos de implementación
No seguir symlinks que salgan del directorio raíz. Rechazar nombres de directorio peligrosos.

## Criterios de aceptación
- [ ] Encuentra skills en las estructuras típicas (fixture con repo tipo monorepo de skills).
- [ ] Reglas de ocultación por profundidad cubiertas.
- [ ] Symlinks que escapan de la raíz se ignoran con diagnóstico.

## Requisitos de testing
Fixtures de directorio en tmp con varias estructuras.

===ISSUE 21
title: feat(core): Fuente de skills GitHub
labels: type:feature, area:core, priority:P0, complexity:M, wave:4
milestone: M1 · Core y adaptadores
deps: 20
---
## Objetivo
Permitir instalar skills desde repositorios de GitHub.

## Contexto
PRD F4; `docs/research/reuse-evaluation.md §2`; riesgo R9.

## Alcance
- Parseo de entrada: `owner/repo`, `owner/repo@ref`, `https://github.com/owner/repo`, `…/tree/<ref>/<subpath>`, `git@github.com:owner/repo.git`.
- Obtención: `git clone --depth 1 [--branch ref]` con el `git` del sistema (vía `env.exec`, timeout configurable) en un directorio temporal; registrar `commit` (`git rev-parse HEAD`).
- Descubrimiento con `discoverSkills` (#20) sobre el subpath.
- `treeSha` de cada skill (`git rev-parse HEAD:<path>`) para detectar actualizaciones (#24).
- Errores: repo inexistente/privado sin acceso → `SOURCE_FETCH_FAILED` con mensaje accionable; `git` no instalado → diagnóstico claro.
- Limpieza de stagings expirados.

## Fuera de alcance
Comprobación de actualizaciones (#24), otros hosts (GitLab…).

## Dependencias
Depende de: #20.

## Interfaces y archivos relevantes
`packages/core/src/sources/github.ts`, registro en `resolver.ts` (solo añadir).

## Requisitos de implementación
Nunca ejecutar nada del repo clonado (`GIT_CONFIG_NOSYSTEM`, sin hooks, `--no-recurse-submodules`). Sin telemetría.

## Criterios de aceptación
- [ ] Todos los formatos de entrada parseados (tests unitarios).
- [ ] Clonado de un repo de prueba local (`file://` creado en el test) funciona sin red.
- [ ] `commit` y `treeSha` correctos.

## Requisitos de testing
Unitarios del parser; integración con repo git local creado en tmp. Un test opcional con red marcado `skip` en CI.

===ISSUE 22
title: feat(core): Catálogo unificado de harnesses, skills y servidores MCP
labels: type:feature, area:core, priority:P0, complexity:M, wave:4
milestone: M1 · Core y adaptadores
deps: 6, 19
---
## Objetivo
Fusionar lo observado por los adaptadores con el registro canónico (y el lock de `npx skills`) en las vistas `CatalogSkill[]`, `CatalogMcpServer[]` y `HarnessInfo[]` que consume la UI.

## Contexto
`docs/ARCHITECTURE.md §4` (observar) y §6; `docs/INTERFACES.md §1` (`CatalogSkill`, `CatalogMcpServer`); `reuse-evaluation.md §2` (lectura del lock).

## Alcance
- `CatalogService`: `harnesses()`, `skills()`, `skill(name)` (con `files` y `skillMd`), `mcp()`.
- Reglas: una skill es `managed` si está en el registro; `harnesses[id].state` desde las presencias; `source` desde registro, o desde `~/.agents/.skill-lock.json` (o `$XDG_STATE_HOME/skills/.skill-lock.json`) como `skills-cli`, o `unknown`.
- Conflictos: mismo nombre con `realDir` distintos en dos harnesses; servidor MCP con el mismo nombre y definición distinta.
- MCP: servidores gestionados desactivados en Claude (ausentes) aparecen como `disabled` gracias al registro.
- Solo lectura; los adaptadores se ejecutan con un `PlanningFs` sin cambios.

## Fuera de alcance
Mutaciones (#23, #25), actualizaciones (#24).

## Dependencias
Depende de: #6, #19.

## Interfaces y archivos relevantes
`packages/core/src/services/catalog.ts`, `packages/core/src/sources/skills-lock.ts`.

## Requisitos de implementación
Usar el adaptador falso de #6 en tests. Tolerar adaptadores que fallan (el error se convierte en `Diagnostic` del harness, el resto del catálogo funciona).

## Criterios de aceptación
- [ ] Con dos adaptadores falsos y registro de fixture, el catálogo es el esperado (snapshot).
- [ ] Lock v3 de `npx skills` leído; versión desconocida → ignorado con diagnóstico.
- [ ] Un adaptador que lanza no rompe el catálogo.

## Requisitos de testing
Unitarios con adaptadores falsos; integración con `populatedHome`.

===ISSUE 23
title: feat(core): SkillService (instalar, asignar, activar/desactivar, desinstalar)
labels: type:feature, area:core, priority:P0, complexity:L, wave:5
milestone: M1 · Core y adaptadores
deps: 6, 11, 19, 20, 22
---
## Objetivo
Orquestar las operaciones de skills produciendo `ChangePlan`s a partir del registro, el almacén y los adaptadores.

## Contexto
`docs/INTERFACES.md §3` (`AgentHubServices.skills`); `docs/ARCHITECTURE.md §4, §6.1`. Historias H2, H3, H6.

## Alcance
- `inspectSource(input)` → guarda el staging con `sourceId` (TTL) y devuelve las skills descubiertas.
- `planInstall({ sourceId, skills, harnesses, mode })`: copia al almacén (o `link` a ruta local), registra `ManagedSkill`, llama a `adapter.skills.planInstall` con `targetDir`; skills inválidas o en conflicto → diagnósticos `error` (plan `blocking`).
- `planAssign({ name, harnessId, installed })`, `planToggle({ name, harnessId, enabled })` (también para skills no gestionadas), `planUninstall({ name })` (de todos los harnesses + almacén + registro; solo gestionadas).
- Todos los planes se crean en el `PlanStore` con `operations` legibles ("Instalar 'pdf' en Codex").

## Fuera de alcance
Actualizaciones (#24), rutas HTTP (#27).

## Dependencias
Depende de: #6, #11, #19, #20, #22.

## Interfaces y archivos relevantes
`packages/core/src/services/skills.ts`, `packages/core/src/services/source-staging.ts`.

## Requisitos de implementación
Un plan = un `PlanningFs`; varias operaciones se componen en el mismo plan. Nunca tocar skills no gestionadas salvo para activar/desactivar.

## Criterios de aceptación
- [ ] Integración (sandbox + adaptador falso): instalar 2 skills en 2 harnesses → aplicar → catálogo muestra `enabled` en ambos.
- [ ] Toggle y re-toggle vuelven al estado de ficheros original.
- [ ] Desinstalar deja el disco como antes de instalar (salvo backups).
- [ ] Conflicto de nombre con skill externa → plan bloqueante con diagnóstico claro.

## Requisitos de testing
Integración end-to-end del core con sandbox y `ApplyEngine` real.

===ISSUE 24
title: feat(core): Comprobación y aplicación de actualizaciones de skills de GitHub
labels: type:feature, area:core, priority:P1, complexity:M, wave:6
milestone: M1 · Core y adaptadores
deps: 21, 23
---
## Objetivo
Detectar si hay versiones nuevas de las skills instaladas desde GitHub y planificar su actualización.

## Contexto
PRD F7; algoritmo de `treeSha` compatible con `vercel-labs/skills` (`reuse-evaluation.md §2`).

## Alcance
- `checkUpdates()`: para cada skill gestionada `github`, obtener el `treeSha` remoto de su carpeta (GitHub Trees API anónima, o con `GITHUB_TOKEN`/`GH_TOKEN`, o `gh api` si existe) y comparar con el registrado. Caché de 10 min.
- `planUpdate({ names })`: re-clonar (#21), reemplazar el contenido en el almacén (`remove-dir` + `copy-dir`), actualizar registro. Los symlinks de los harnesses no cambian.
- Skills locales en modo `copy`: "actualizar desde origen" (comparar `computeTreeHash`).

## Fuera de alcance
Actualizaciones automáticas en segundo plano; skills instaladas con `npx skills` (solo se informa).

## Dependencias
Depende de: #21, #23.

## Interfaces y archivos relevantes
`packages/core/src/services/updates.ts`.

## Requisitos de implementación
Errores de red/rate limit → diagnóstico por skill, nunca fallo global.

## Criterios de aceptación
- [ ] Con un repo git local con un commit nuevo, se detecta la actualización y el plan la aplica.
- [ ] Sin cambios → `updateAvailable: false`.

## Requisitos de testing
Integración con repo git local; cliente de la API de GitHub inyectable y mockeado.

===ISSUE 25
title: feat(core): McpService (crear, editar, asignar por harness, eliminar, importar)
labels: type:feature, area:core, priority:P0, complexity:L, wave:5
milestone: M1 · Core y adaptadores
deps: 6, 11, 13, 19, 22
---
## Objetivo
Orquestar las operaciones de servidores MCP produciendo `ChangePlan`s.

## Contexto
`docs/ARCHITECTURE.md §6.2`; `docs/INTERFACES.md §2–§3`; PRD F8, F9; H4.

## Alcance
- `planUpsert({ server, targets })`: valida (nombre, transporte, `{ keep: true }` resuelto con el valor actual del registro/presencia), actualiza el registro y llama a `adapter.mcp.planUpsert` por cada harness con su `enabled`; harnesses que dejan de estar en `targets` → `planRemove`.
- `planToggle({ name, harnessId, enabled })`: si el harness no soporta `disableInPlace`, activar usa la definición del registro.
- `planRemove({ name, harnesses? })`.
- `planImport({ names })`: crea entradas gestionadas a partir de presencias; si el mismo nombre existe en ambos harnesses con definiciones equivalentes → una entrada; si difieren → diagnóstico `CONFLICT` (bloqueante) con el detalle.
- Los diagnósticos de traducción de los adaptadores se propagan al plan.

## Fuera de alcance
Arrancar o comprobar servidores (#53). Llavero (#48).

## Dependencias
Depende de: #6, #11, #13, #19, #22.

## Interfaces y archivos relevantes
`packages/core/src/services/mcp.ts`.

## Requisitos de implementación
Los secretos literales se guardan en `registry.json` (0600) solo si el servidor está gestionado. Los diffs del plan se redactan al exponerse (lo hace el servidor con #13).

## Criterios de aceptación
- [ ] Crear servidor para 2 harnesses → aplicar → listado correcto en ambos.
- [ ] Desactivar en un harness sin `disableInPlace` y reactivar recupera la definición idéntica.
- [ ] Importar dos definiciones idénticas → una entrada; distintas → conflicto.
- [ ] `{ keep: true }` conserva el secreto existente sin que viaje por la API.

## Requisitos de testing
Integración con sandbox, adaptador falso y `ApplyEngine` real.
