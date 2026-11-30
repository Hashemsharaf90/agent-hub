===ISSUE 26
title: feat(server): Esqueleto Hono, seguridad localhost y ejecutable agent-hub
labels: type:feature, area:server, priority:P0, complexity:M, wave:3
milestone: M2 · API
deps: 4, 5
---
## Objetivo
Crear el servidor HTTP local seguro y el ejecutable `agent-hub`, sobre el que se montarán las rutas.

## Contexto
`docs/ARCHITECTURE.md §1, §7` (amenazas y mitigaciones); `docs/INTERFACES.md §2`. PRD F13 (sandbox).

## Alcance
- `createApp({ services, token, port })` con Hono: prefijo `/api`, middleware de token (`X-Agent-Hub-Token`), comprobación de `Host` (`127.0.0.1:<port>`/`localhost:<port>`) y de `Origin` en métodos mutantes, sin CORS, manejador de errores que mapea `AgentHubError` → `ApiError` + código HTTP, validación de cuerpos con los esquemas de `contracts`.
- `GET /api/health`.
- Servir estáticos de `apps/web/dist` con el token inyectado en `index.html` (`<meta name="agent-hub-token">`).
- CLI `agent-hub [--home <dir>] [--port <n>] [--no-open]`: crea `Environment` (sandbox si `--home`), servicios (stub hasta #27–#29), escucha solo en `127.0.0.1`, abre el navegador.
- Punto de registro de rutas `src/routes/index.ts` y de adaptadores `src/adapters.ts` (lista vacía o adaptadores falsos).

## Fuera de alcance
Rutas de dominio (#27–#29).

## Dependencias
Depende de: #4, #5.

## Interfaces y archivos relevantes
`apps/server/src/{app,cli,security,errors,static}.ts`, `apps/server/src/routes/index.ts`, `apps/server/src/adapters.ts`, `apps/server/package.json` (bin).

## Requisitos de implementación
Token de 32 bytes aleatorios por arranque. Puerto por defecto 4519, con fallback al siguiente libre.

## Criterios de aceptación
- [ ] Peticiones sin token → 401; `Host` ajeno → 403; `Origin` ajeno en POST → 403.
- [ ] El servidor no escucha en `0.0.0.0`.
- [ ] `agent-hub --home /tmp/x --no-open` arranca y `/api/health` responde.

## Requisitos de testing
Tests con `app.request()` de cada regla de seguridad y del mapeo de errores.

===ISSUE 27
title: feat(server): Rutas de harnesses y skills
labels: type:feature, area:server, priority:P0, complexity:M, wave:6
milestone: M2 · API
deps: 22, 23, 26
---
## Objetivo
Exponer por HTTP el catálogo y las operaciones de skills.

## Contexto
`docs/INTERFACES.md §2` (rutas `/harnesses*`, `/skills*`).

## Alcance
Rutas: `GET /harnesses`, `POST /harnesses/refresh`, `GET /skills`, `GET /skills/:name`, `POST /skills/sources/inspect`, `POST /skills/plan/{install,toggle,assign,uninstall,update}`, `GET /skills/updates`. Planes devueltos con diffs calculados y redactados (`redactText`). Registro de los adaptadores reales en `src/adapters.ts` (solo añadir líneas).

## Fuera de alcance
MCP (#28), planes/backups (#29).

## Dependencias
Depende de: #22, #23, #26 (y #24 para `updates`; si no está, esas dos rutas devuelven 501 y se completan después).

## Interfaces y archivos relevantes
`apps/server/src/routes/{harnesses,skills}.ts`, `apps/server/src/plan-dto.ts` (diffs + redacción), líneas en `routes/index.ts` y `adapters.ts`.

## Requisitos de implementación
Respuestas validadas contra los esquemas de `contracts` en tests.

## Criterios de aceptación
- [ ] Todas las rutas responden con el esquema correcto en un sandbox `populatedHome`.
- [ ] Flujo inspect → plan/install → (apply vía #29 o servicio) funciona en test.
- [ ] Ningún diff contiene secretos de la fixture.

## Requisitos de testing
Tests de API con sandbox.

===ISSUE 28
title: feat(server): Rutas de servidores MCP
labels: type:feature, area:server, priority:P0, complexity:M, wave:6
milestone: M2 · API
deps: 25, 26
---
## Objetivo
Exponer por HTTP el listado y las operaciones de MCP, garantizando que los secretos nunca salen en claro.

## Contexto
`docs/INTERFACES.md §2` (rutas `/mcp*`) y §4 (redacción).

## Alcance
`GET /mcp` (redactado), `POST /mcp/plan/{upsert,toggle,remove,import}`. Soporte de `{ keep: true }` en `upsert`.

## Fuera de alcance
Arrancar servidores MCP.

## Dependencias
Depende de: #25, #26.

## Interfaces y archivos relevantes
`apps/server/src/routes/mcp.ts`, línea en `routes/index.ts`.

## Requisitos de implementación
Reutilizar `plan-dto.ts` de #27 si ya existe; si no, crearlo en esta issue y coordinar en el comentario de la issue.

## Criterios de aceptación
- [ ] `GET /mcp` nunca devuelve un literal secreto (test con fixtures que los contienen).
- [ ] Upsert con `{ keep: true }` preserva el valor existente.

## Requisitos de testing
Tests de API con sandbox, incluido un test de "no fuga" que busca los secretos de la fixture en todas las respuestas.

===ISSUE 29
title: feat(server): Rutas de planes y backups
labels: type:feature, area:server, priority:P0, complexity:S, wave:5
milestone: M2 · API
deps: 10, 11, 26
---
## Objetivo
Exponer la consulta y aplicación de planes y la gestión de backups.

## Contexto
`docs/INTERFACES.md §2` (`/plans/:id`, `/plans/:id/apply`, `/backups*`).

## Alcance
`GET /plans/:id`, `POST /plans/:id/apply` (409 `PLAN_STALE`, 410 `PLAN_EXPIRED`), `GET /backups`, `GET /backups/:id`, `POST /backups/:id/plan-restore`.

## Fuera de alcance
Construcción de planes de dominio (#27, #28).

## Dependencias
Depende de: #10, #11, #26.

## Interfaces y archivos relevantes
`apps/server/src/routes/{plans,backups}.ts`, línea en `routes/index.ts`.

## Requisitos de implementación
Las respuestas nunca incluyen el contenido bruto de backups, solo diffs redactados.

## Criterios de aceptación
- [ ] Aplicar un plan válido escribe y devuelve `backupId`.
- [ ] Plan obsoleto → 409 con lista de ficheros.
- [ ] Restaurar un backup vía plan + apply devuelve el árbol original.

## Requisitos de testing
Tests de API con sandbox.

===ISSUE 30
title: feat(web): Shell de la aplicación (layout, navegación, tema, i18n preparado)
labels: type:feature, area:web, priority:P0, complexity:M, wave:1
milestone: M3 · Interfaz
deps: 1
---
## Objetivo
Crear el esqueleto visual de la SPA sobre el que se construyen todas las vistas.

## Contexto
PRD §2 (principios de experiencia) y F12; `docs/ARCHITECTURE.md §3` (`apps/web`).

## Alcance
- Vite + React 19 + TypeScript + React Router + Tailwind CSS v4 + primitivas Radix (switch, dialog, tabs, tooltip).
- Layout: barra lateral (Dashboard, Skills, Servidores MCP, Cambios y backups), cabecera con indicador "modo sandbox" y botón "Refrescar".
- Rutas vacías con estados *empty* para cada sección en `src/routes.tsx`.
- Design tokens (color, espaciado, tipografía) en CSS variables; tema claro/oscuro según sistema.
- Cadenas externalizadas (`src/i18n/es.ts`, `en.ts`) con un `t()` mínimo.
- Componentes base: `Button`, `Switch`, `Badge` (estado: activado/desactivado/no instalado), `Card`, `EmptyState`, `ErrorState`, `Spinner`.

## Fuera de alcance
Datos reales o mocks (#31), vistas concretas.

## Dependencias
Depende de: #1.

## Interfaces y archivos relevantes
`apps/web/**` excepto `src/mocks/**` y `src/api/**`.

## Requisitos de implementación
Accesible: foco visible, navegación por teclado, `aria-label` en switches. Responsive hasta 1024 px de ancho mínimo cómodo.

## Criterios de aceptación
- [ ] Navegación entre las 4 secciones funciona.
- [ ] Componentes base con historias de uso en un `/__playground` (solo dev) o tests.
- [ ] Sin errores de axe en el layout (test con `vitest-axe` o similar).

## Requisitos de testing
Tests de componentes con Testing Library.

===ISSUE 31
title: feat(web): Capa de datos (cliente API, TanStack Query) y mocks MSW
labels: type:feature, area:web, priority:P0, complexity:M, wave:3
milestone: M3 · Interfaz
deps: 4, 30
---
## Objetivo
Conectar la web al contrato del API con hooks tipados y mocks MSW, para que las vistas se desarrollen sin servidor.

## Contexto
`docs/INTERFACES.md §2`; fixtures de `@agent-hub/contracts` (#4).

## Alcance
- `src/api/client.ts`: instancia de `createApiClient` leyendo el token del `<meta>`.
- `src/api/hooks/*.ts`: `useHarnesses`, `useSkills`, `useSkill`, `useMcpServers`, `usePlan`, `useApplyPlan`, `useBackups`, mutaciones `usePlan*` con invalidación de caché tras aplicar.
- `src/mocks/handlers.ts` (MSW) con estado en memoria basado en fixtures: los `plan/*` devuelven planes de ejemplo y `apply` muta el estado mock.
- Modo `pnpm -F @agent-hub/web dev:mock`.

## Fuera de alcance
Vistas.

## Dependencias
Depende de: #4, #30.

## Interfaces y archivos relevantes
`apps/web/src/api/**`, `apps/web/src/mocks/**`, `apps/web/src/main.tsx` (solo arranque de MSW en modo mock).

## Requisitos de implementación
Errores del API mapeados a `AgentHubError` y mostrados con `ErrorState`/toasts.

## Criterios de aceptación
- [ ] `dev:mock` arranca con datos de fixtures.
- [ ] Hooks probados contra MSW.

## Requisitos de testing
Tests de hooks con MSW.

===ISSUE 32
title: feat(web): Revisión de cambios (diff por fichero y confirmación)
labels: type:feature, area:web, priority:P0, complexity:M, wave:4
milestone: M3 · Interfaz
deps: 31
---
## Objetivo
Componente reutilizable que presenta un `ChangePlan` de forma comprensible y permite aplicarlo.

## Contexto
PRD principio 1 ("nada se escribe sin que el usuario lo vea") y F10; `ARCHITECTURE.md §4`.

## Alcance
- `<ChangeReview plan onApplied onCancel>` (modal o panel): resumen en lenguaje de usuario (`operations[].summary`), agrupación por harness, lista de ficheros con icono por `kind`, diff unificado coloreado y plegable, diagnósticos (errores bloquean el botón Aplicar), nota "se creará una copia de seguridad".
- Manejo de `PLAN_STALE` ("la configuración ha cambiado, volver a calcular") y `PLAN_EXPIRED`.
- Tras aplicar: toast con enlace al backup.

## Fuera de alcance
Vistas que lo invocan.

## Dependencias
Depende de: #31.

## Interfaces y archivos relevantes
`apps/web/src/components/change-review/**`.

## Requisitos de implementación
Diffs largos virtualizados o truncados con "ver más". Accesible por teclado.

## Criterios de aceptación
- [ ] Muestra un plan de fixture con varios ficheros y diagnósticos.
- [ ] Botón Aplicar deshabilitado si `blocking`.
- [ ] Flujos de `PLAN_STALE` y éxito cubiertos.

## Requisitos de testing
Tests de componente con MSW.

===ISSUE 33
title: feat(web): Dashboard de harnesses
labels: type:feature, area:web, priority:P1, complexity:S, wave:4, good first issue, reserved:human
milestone: M3 · Interfaz
deps: 31
---
## Objetivo
Pantalla inicial con el estado de cada harness detectado.

## Contexto
PRD H1 y F1/F12.

## Alcance
Tarjeta por harness: nombre, versión, ruta de configuración, estado (detectado / no detectado con enlace a docs), contadores de skills (activadas/desactivadas) y MCP; diagnósticos como avisos; accesos directos a Skills y MCP filtrados por harness.

## Fuera de alcance
Acciones de modificación.

## Dependencias
Depende de: #31.

## Interfaces y archivos relevantes
`apps/web/src/features/dashboard/**`, línea en `src/routes.tsx`.

## Requisitos de implementación
Usar `useHarnesses`, `useSkills`, `useMcpServers`. Componentes base de #30.

## Criterios de aceptación
- [ ] Con fixtures: 2 tarjetas con contadores correctos.
- [ ] Harness no instalado se muestra sin errores.

## Requisitos de testing
Test de vista con MSW.

===ISSUE 34
title: feat(web): Catálogo de skills con matriz de activación por harness
labels: type:feature, area:web, priority:P0, complexity:M, wave:5
milestone: M3 · Interfaz
deps: 31, 32
---
## Objetivo
Vista principal de skills: lista unificada con un interruptor por harness.

## Contexto
PRD F2, F5, F6; H3.

## Alcance
- Tabla/lista con: nombre, descripción, origen (badge local/GitHub/npx skills/desconocido), "gestionada" vs "externa", columna por harness con `Switch` (activada/desactivada) o "Añadir" si `absent` (solo gestionadas), indicadores de conflicto y de actualización disponible.
- Búsqueda por texto, filtros por harness/estado/origen.
- Acciones: toggle → `usePlanSkillToggle` → `<ChangeReview>`; añadir/quitar de harness; desinstalar (gestionadas) con confirmación.
- Botón "Instalar skill" que abre el asistente (#36).

## Fuera de alcance
Asistente de instalación (#36), detalle (#35).

## Dependencias
Depende de: #31, #32.

## Interfaces y archivos relevantes
`apps/web/src/features/skills/catalog/**`, línea en `src/routes.tsx`.

## Requisitos de implementación
Switches con `aria-label` "Activar <skill> en <harness>". Skills `readOnly` sin controles. Columnas generadas a partir de `HarnessInfo[]` (no hardcodear harnesses).

## Criterios de aceptación
- [ ] Toggle muestra el plan y, tras aplicar, el nuevo estado.
- [ ] Filtros y búsqueda funcionan.
- [ ] Añadir un tercer harness en fixtures añade una columna sin cambiar código.

## Requisitos de testing
Tests de vista con MSW.

===ISSUE 35
title: feat(web): Detalle de skill
labels: type:feature, area:web, priority:P1, complexity:S, wave:5, reserved:human
milestone: M3 · Interfaz
deps: 31
---
## Objetivo
Página de detalle de una skill.

## Contexto
PRD F2.

## Alcance
`/skills/:name`: SKILL.md renderizado (markdown seguro, sin HTML crudo), frontmatter en tabla, lista de ficheros, origen (repo/commit/ruta), estado por harness y rutas en disco, diagnósticos, mismas acciones que la fila del catálogo.

## Fuera de alcance
Edición de skills.

## Dependencias
Depende de: #31.

## Interfaces y archivos relevantes
`apps/web/src/features/skills/detail/**`, línea en `src/routes.tsx`.

## Requisitos de implementación
Renderizado markdown sin `dangerouslySetInnerHTML` de contenido no saneado.

## Criterios de aceptación
- [ ] Muestra la skill de fixture completa.
- [ ] Un SKILL.md con `<script>` no ejecuta nada.

## Requisitos de testing
Test de vista + test de saneado.

===ISSUE 36
title: feat(web): Asistente de instalación de skills (local y GitHub)
labels: type:feature, area:web, priority:P0, complexity:L, wave:5
milestone: M3 · Interfaz
deps: 31, 32
---
## Objetivo
Flujo guiado para instalar skills.

## Contexto
PRD F3, F4; H2, H6.

## Alcance
Pasos: (1) origen: pestaña GitHub (`owner/repo` o URL) o Local (ruta + modo enlace/copia); (2) inspección → lista de skills descubiertas con checkbox, descripción, ficheros y diagnósticos (inválidas deshabilitadas, aviso "las skills pueden contener scripts; Agent Hub no los ejecuta"); (3) selección de harnesses (detectados preseleccionados); (4) `<ChangeReview>`; (5) éxito con enlace al catálogo.

## Fuera de alcance
Explorador de skills (#52).

## Dependencias
Depende de: #31, #32.

## Interfaces y archivos relevantes
`apps/web/src/features/skills/install/**`, línea en `src/routes.tsx`.

## Requisitos de implementación
Estados de carga y error claros (repo inexistente, sin `git`, etc.). Validación de entrada en cliente.

## Criterios de aceptación
- [ ] Flujo completo con MSW para ambos orígenes.
- [ ] Conflictos de nombre visibles antes de confirmar.

## Requisitos de testing
Test de flujo con MSW.

===ISSUE 37
title: feat(web): Listado de servidores MCP con matriz por harness
labels: type:feature, area:web, priority:P0, complexity:M, wave:5
milestone: M3 · Interfaz
deps: 31, 32
---
## Objetivo
Vista de todos los servidores MCP con su estado por harness.

## Contexto
PRD F8, F9.

## Alcance
Lista: nombre, transporte (stdio/http), resumen (comando o URL), gestionado/no gestionado, columna por harness con `Switch`, conflictos. Acciones: toggle, eliminar (de un harness o de todos), "Importar" servidores no gestionados (selección múltiple), botón "Añadir servidor" (#38), editar.

## Fuera de alcance
Formulario (#38).

## Dependencias
Depende de: #31, #32.

## Interfaces y archivos relevantes
`apps/web/src/features/mcp/list/**`, línea en `src/routes.tsx`.

## Requisitos de implementación
Columnas a partir de `HarnessInfo[]`. Indicar cuando "desactivar" en un harness implica retirar la entrada (`disableInPlace: false`) con un tooltip.

## Criterios de aceptación
- [ ] Toggle e importación muestran el plan y actualizan la vista.
- [ ] Ningún valor secreto aparece en la vista.

## Requisitos de testing
Tests de vista con MSW.

===ISSUE 38
title: feat(web): Formulario de alta y edición de servidor MCP
labels: type:feature, area:web, priority:P0, complexity:M, wave:5
milestone: M3 · Interfaz
deps: 31, 32
---
## Objetivo
Crear y editar servidores MCP sin conocer los formatos nativos.

## Contexto
PRD H4; `INTERFACES.md §2` (`McpServerInput`, `{ keep: true }`).

## Alcance
- Campos: nombre, descripción, transporte (stdio: comando, argumentos como lista editable, cwd, variables de entorno; http: URL, cabeceras, token bearer desde variable).
- Cada variable/cabecera: "valor" o "leer de variable de entorno" (recomendado; `{ fromEnv }`), con detección de secreto y campo enmascarado; en edición, los secretos existentes muestran "•••• (mantener)" y se envían como `{ keep: true }` salvo que se reemplacen.
- Selección de harnesses (avisos de capacidades: p. ej. `cwd` no soportado en Claude Code).
- Envío → `<ChangeReview>`.
- Pegar JSON de configuración (formato `mcpServers` de Claude) para autocompletar (P2, opcional).

## Fuera de alcance
OAuth login.

## Dependencias
Depende de: #31, #32.

## Interfaces y archivos relevantes
`apps/web/src/features/mcp/form/**`, línea en `src/routes.tsx`.

## Requisitos de implementación
Validación con los esquemas de `contracts`. Nunca guardar secretos en `localStorage`.

## Criterios de aceptación
- [ ] Alta stdio y http con MSW.
- [ ] Editar sin tocar un secreto envía `{ keep: true }`.
- [ ] Mensajes de validación accesibles.

## Requisitos de testing
Tests de formulario con MSW.

===ISSUE 39
title: feat(web): Vista de cambios y backups con restauración
labels: type:feature, area:web, priority:P1, complexity:S, wave:5, reserved:human
milestone: M3 · Interfaz
deps: 31, 32
---
## Objetivo
Listar las copias de seguridad y restaurarlas.

## Contexto
PRD F11, H5.

## Alcance
Lista cronológica de backups (fecha, motivo, ficheros afectados), detalle, botón "Restaurar" → `plan-restore` → `<ChangeReview>`.

## Fuera de alcance
Borrar backups manualmente.

## Dependencias
Depende de: #31, #32.

## Interfaces y archivos relevantes
`apps/web/src/features/backups/**`, línea en `src/routes.tsx`.

## Requisitos de implementación
Fechas relativas y absolutas. Estado vacío explicativo.

## Criterios de aceptación
- [ ] Restaurar un backup de fixture muestra el plan y, tras aplicar, el toast.

## Requisitos de testing
Test de vista con MSW.

===ISSUE 40
title: feat: Integración web ↔ servidor y modo de desarrollo unificado
labels: type:feature, area:infra, priority:P0, complexity:M, wave:7
milestone: M4 · Integración
deps: 27, 28, 29, 33, 34, 36, 37, 38
---
## Objetivo
Que `pnpm dev` y `agent-hub` ofrezcan la aplicación completa funcionando contra el backend real.

## Contexto
`docs/ARCHITECTURE.md §1`. Hasta ahora la web se desarrolló contra MSW.

## Alcance
- `pnpm dev`: crea/reutiliza `.sandbox/` (fixture `populatedHome`), arranca el servidor con `--home .sandbox` y Vite con proxy `/api` e inyección de token en dev.
- `pnpm build` produce `apps/web/dist` servido por `apps/server`; `pnpm start` = `agent-hub`.
- Corrección de desajustes de contrato detectados (cada uno documentado; si no son triviales → issue nueva).
- Prueba manual guiada de las historias H1–H5 en sandbox (checklist en la PR con capturas).

## Fuera de alcance
E2E automatizados (#41).

## Dependencias
Depende de: #27, #28, #29, #33, #34, #36, #37, #38.

## Interfaces y archivos relevantes
`package.json` raíz (scripts), `apps/web/vite.config.ts`, `apps/server/src/static.ts`, `scripts/dev.mjs`.

## Requisitos de implementación
`pnpm dev` jamás usa el HOME real.

## Criterios de aceptación
- [ ] H1–H5 funcionan de punta a punta en sandbox (capturas).
- [ ] `pnpm build && pnpm start -- --home /tmp/x` sirve la app.

## Requisitos de testing
Checklist manual + `pnpm check` verde.

===ISSUE 41
title: test(e2e): Pruebas end-to-end con Playwright sobre HOME sandbox
labels: type:test, area:infra, priority:P1, complexity:M, wave:8
milestone: M4 · Integración
deps: 40
---
## Objetivo
Automatizar las historias principales del PRD.

## Contexto
`docs/ARCHITECTURE.md §8` (E2E).

## Alcance
`e2e/` con Playwright: fixture que crea un sandbox y arranca `agent-hub --home`; tests: H1 dashboard; H2 instalar skill desde repo git local en 2 harnesses; H3 desactivar en Codex y verificar `config.toml` en disco; H4 alta MCP con secreto (verificar que no aparece en el DOM); H5 restaurar backup. Job de CI (solo ubuntu) en PRs que tocan `apps/**` y en `main`.

## Fuera de alcance
Harnesses reales.

## Dependencias
Depende de: #40.

## Interfaces y archivos relevantes
`e2e/**`, `playwright.config.ts`, `.github/workflows/e2e.yml`.

## Requisitos de implementación
Tests independientes (sandbox por test). Sin red.

## Criterios de aceptación
- [ ] 5 escenarios verdes en CI.
- [ ] Trazas de Playwright como artefacto en fallos.

## Requisitos de testing
Lo propio.

===ISSUE 42
title: test(smoke): Verificación automática opt-in con harnesses reales
labels: type:test, area:infra, priority:P1, complexity:M, wave:5
milestone: M4 · Integración
deps: 14, 15, 16, 17
---
## Objetivo
Comprobar que Claude Code y Codex reales aceptan los ficheros que generan los adaptadores.

## Contexto
`docs/ARCHITECTURE.md §8` (humo); riesgo R2. Complementa el spike #18.

## Alcance
`scripts/smoke/run.mjs`: crea sandbox, usa los adaptadores para instalar una skill y un MCP stdio y uno http en ambos harnesses, aplica, y ejecuta `claude mcp list`/`get` y `codex mcp list`/`get` con `HOME`/`CLAUDE_CONFIG_DIR`/`CODEX_HOME` apuntando al sandbox; verifica salida. Se salta un harness si su binario no está. Comando `pnpm smoke`.

## Fuera de alcance
CI (requiere binarios y posiblemente login).

## Dependencias
Depende de: #14, #15, #16, #17.

## Interfaces y archivos relevantes
`scripts/smoke/**`, script en `package.json` raíz (solo añadir).

## Requisitos de implementación
Jamás tocar el HOME real (aserción al inicio). Sin red salvo lo que hagan los harnesses.

## Criterios de aceptación
- [ ] `pnpm smoke` pasa en la máquina de referencia (salida pegada en la PR, con versiones).

## Requisitos de testing
Lo propio.

===ISSUE 43
title: docs: Guía de usuario y FAQ de seguridad
labels: type:docs, area:docs, priority:P1, complexity:S, wave:8, good first issue, reserved:human
milestone: M4 · Integración
deps: 40
---
## Objetivo
Documentación para usuarios finales.

## Contexto
PRD §2 y §6.

## Alcance
`README.md` (qué es, instalación `npx agent-hub`, primer uso, capturas), `docs/user-guide.md` (skills, MCP, backups, modo sandbox), `docs/security.md` (qué ficheros toca y cuáles nunca, secretos, servidor local).

## Fuera de alcance
Documentación de desarrollo (ya existe).

## Dependencias
Depende de: #40.

## Interfaces y archivos relevantes
`README.md`, `docs/user-guide.md`, `docs/security.md`.

## Requisitos de implementación
Capturas tomadas en sandbox (sin datos personales).

## Criterios de aceptación
- [ ] Un usuario nuevo puede instalar una skill siguiendo solo la guía (validado por otra persona).

## Requisitos de testing
Revisión por un segundo colaborador.

===ISSUE 44
title: chore(release): Publicación de la versión 0.1.0
labels: type:chore, area:infra, priority:P2, complexity:S, wave:9
milestone: M4 · Integración
deps: 40, 41, 43
---
## Objetivo
Publicar el MVP para que pueda ejecutarse con `npx agent-hub`.

## Contexto
ADR-001 (distribución npm).

## Alcance
Empaquetado de `apps/server` con la web incluida como paquete npm `agent-hub` (o el nombre disponible), `CHANGELOG.md`, tag `v0.1.0`, release de GitHub, workflow de publicación manual (`workflow_dispatch`).

## Fuera de alcance
Binarios de escritorio.

## Dependencias
Depende de: #40, #41, #43.

## Interfaces y archivos relevantes
`apps/server/package.json`, `.github/workflows/release.yml`, `CHANGELOG.md`.

## Requisitos de implementación
Publicación solo con aprobación del responsable de producto. Decidir licencia antes (pregunta abierta del PRD).

## Criterios de aceptación
- [ ] `npx agent-hub@0.1.0 --home /tmp/x` funciona en una máquina limpia.

## Requisitos de testing
Prueba de instalación limpia en CI (ubuntu, macOS).
