# Guía de Contribución — RivalFit

## Sistema de tickets

Cada cambio de código, grande o pequeño, debe estar vinculado a un GitHub Issue.  
Los issues se numeran automáticamente por GitHub (#1, #2, …) y se referencian como `#NNN`.

---

## Branches

### Formato

```
tipo/NNN-descripcion-corta-en-kebab-case
```

### Tipos

| Tipo       | Uso                                      | Ejemplo                           |
|------------|------------------------------------------|-----------------------------------|
| `feature`  | Nueva funcionalidad                      | `feature/42-wod-tv-pause-button`  |
| `fix`      | Corrección de bug                        | `fix/17-lateral-scroll-landing`   |
| `chore`    | Mantenimiento, refactor, dependencias    | `chore/55-update-next-16`         |
| `hotfix`   | Fix urgente directo a producción         | `hotfix/88-payment-crash`         |
| `security` | Parches de seguridad                     | `security/33-rate-limiting`       |
| `docs`     | Solo documentación                       | `docs/12-update-schema-md`        |

### Reglas

- **Nunca** commitear directamente a `main` para trabajo nuevo.
- `main` = producción. Todo lo que esté aquí puede ir a Vercel.
- Los branches se crean desde `main` y se mergean via Pull Request.

---

## Commits

### Formato

```
tipo(scope): descripción breve [#NNN]
```

### Tipos de commit

| Tipo       | Cuándo usarlo                                    |
|------------|--------------------------------------------------|
| `feat`     | Añade funcionalidad nueva                        |
| `fix`      | Corrige un bug                                   |
| `chore`    | Cambio de mantenimiento sin afectar funcionalidad|
| `perf`     | Mejora de rendimiento                            |
| `security` | Hardening, parches de seguridad                  |
| `docs`     | Solo cambios de documentación                    |
| `refactor` | Refactor sin cambio de comportamiento            |
| `test`     | Añadir o corregir tests                          |
| `ci`       | Cambios en CI/CD, pipelines                      |

### Ejemplos

```
feat(wod-tv): add pause/resume button [#42]
fix(landing): remove horizontal scroll on mobile [#17]
chore(deps): update eslint-plugin-react-hooks to 7.0.2 [#55]
security(api): add rate limiting to auth routes [#33]
```

---

## Pull Requests

1. Crea el issue primero (si no existe).
2. Crea el branch desde `main` con el formato correcto.
3. Haz tus commits siguiendo la convención.
4. Abre el PR — se cargará la plantilla automáticamente.
5. Referencia el issue con `Closes #NNN` en el cuerpo del PR.
6. Espera el build de Vercel (preview URL) antes de pedir review.

---

## Labels

### Tipo
- `type: feature` — nueva funcionalidad
- `type: bug` — algo roto
- `type: fix` — corrección
- `type: chore` — mantenimiento
- `type: security` — seguridad
- `type: performance` — rendimiento
- `type: docs` — documentación

### Prioridad
- `priority: P0 · critical` — bloquea producción YA
- `priority: P1 · high` — próximo sprint
- `priority: P2 · medium` — backlog activo
- `priority: P3 · low` — backlog futuro

### Área
`area: frontend` · `area: backend` · `area: database` · `area: payments` · `area: auth` · `area: mobile` · `area: CI/CD` · `area: landing`

---

## Milestones / Versiones

| Milestone             | Descripción                                        | Estado    |
|-----------------------|----------------------------------------------------|-----------|
| v1.0.0 · Producción   | Release inicial, ESLint, seguridad hardening       | ✅ Cerrado |
| v1.1.0 · Estabilización | Bug fixes, lint cleanup, rendimiento             | 🔵 Abierto |
| v1.2.0 · Funcionalidades | Nuevas features, analytics, UX                 | 🔵 Abierto |
| v2.0.0 · iOS Launch   | App Store iOS, expansión de mercado                | 🔵 Futuro  |

---

## Verificación antes de hacer PR

```bash
npm run lint        # 0 errors, < 3100 warnings
npm run typecheck   # 0 errors
npm run build       # build exitoso
```
