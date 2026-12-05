# RFC: Rediseño visual y separación de responsabilidades (HTML / SCSS / TS)

- **Estado:** Propuesta — pendiente de aprobación del operador
- **Alcance:** Frontend React (`Matisse.front.React-TailAdmin`)
- **Fecha:** 2026-10-31 (snapshot de análisis)

---

## 1. Contexto y diagnóstico del código actual

### 1.1 Stack vigente

| Capa | Tecnología | Observación |
|---|---|---|
| UI | React 19 + TypeScript 5.7 | Correcto, estable |
| Build | Vite 6 + `vite-plugin-svgr` | CSS Modules con `.module.scss` ya soportados por Vite |
| Estilos | Tailwind CSS v4 (utility-first, clases inline en JSX) | **Sin ninguna separación de estilos** |
| Estado servidor | TanStack Query (parcial, según `ARCHITECTURE.md`) | Convivencia desigual: hay páginas con `fetch` manual |
| Tests | Vitest + Testing Library + MSW | Consultas por rol/texto, **no por clases CSS** → refactor de estilos es seguro |

### 1.2 Hallazgos concretos (evidencia)

1. **Ausencia total de separación markup/estilo/lógica.** Ejemplo extremo:
   [`src/pages/Slips.tsx`](../src/pages/Slips.tsx) = **2.358 líneas** que mezclan:
   llamadas `fetch` directas, parsing de lecturas de gas, aritmética de meses,
   estado de UI y presentación con ~40 clases Tailwind por elemento.
   [`src/components/modal/BankStatementImportModal.tsx`](../src/components/modal/BankStatementImportModal.tsx) = 1.485 líneas, mismo patrón.

2. **CSS global único con `@apply` masivo.**
   [`src/index.css`](../src/index.css) = 781 líneas, incluye restos del template
   TailAdmin (carruseles Swiper, `taskCheckbox`, `form-check`, fullcalendar) que
   no corresponden a la app real. El uso de `@apply` a escala es el anti-patrón
   documentado de Tailwind: duplica reglas y genera CSS muerto.

3. **Lógica de presentación duplicada.** `formatBrl` está copiado en al menos 6
   archivos (`KpiCards.tsx`, `PendingSlipsTable.tsx`, `AccountLedgerPanel.tsx`,
   `Accounts.tsx`, etc.). No hay capa de diseño compartida.

4. **Iconos inline gigantes.** [`src/layout/AppHeader.tsx`](../src/layout/AppHeader.tsx)
   incrusta 3 SVGs de ~1 KB cada uno en el JSX, mientras
   [`src/icons/index.ts`](../src/icons/index.ts) ya exporta 50+ iconos como
   componentes React vía svgr. Inconsistencia y JSX ilegible.

5. **Tokens de diseño sin adoptar.** El `@theme` de Tailwind define paleta de
   marca (`--color-brand-*`), pero los componentes usan también colores crudos
   (`emerald-50`, `red-500/10`, `amber-50`…) → tema inconsistente, dark mode
   resuelto con `dark:` variants salpimentadas en cada clase.

6. **Código muerto del template.** Sin referencias desde rutas ni componentes:
   `components/ecommerce/*` (0 referencias), `components/ui/videos/*`,
   `pages/Calendar.tsx`, `pages/Forms/*`, `pages/Tables/*`, `pages/UiElements/*`,
   `pages/Charts/*`, `pages/UserProfiles.tsx`, `pages/Blank.tsx`.
   `App.tsx` solo enruta 11 páginas reales.

7. **Sidebar acoplado.** [`src/layout/AppSidebar.tsx`](../src/layout/AppSidebar.tsx)
   (365 líneas) mezcla datos de navegación, lógica de submenús con `useEffect`/`refs`
   y toda la presentación inline.

8. **Higiene de trabajo.** Hay **25 archivos modificados sin commitear** en `main`
   (trabajo local del operador). Cualquier refactor grande debe partir de un
   estado limpio o de una rama dedicada.

### 1.3 Métricas objetivo (ISO/IEC 25010 — mantenibilidad)

| Métrica | Hoy | Meta |
|---|---|---|
| Líneas máximas por componente | 2.358 | < 300 (lógica extraída a hooks/utils) |
| Archivos de estilo globales | 1 (`index.css`, 781 líneas) | Tokens + base; estilos por componente en módulos |
| Helpers de formato duplicados | ≥ 6 copias | 1 (`src/utils/format.ts`) |
| Páginas/rutas demo no ruteadas | ~10 archivos + ~15 componentes | Eliminados |
| Consultas de test por clase CSS | 0 (rol/texto) | 0 (se mantiene) |

---

## 2. Objetivo

Reformular el visual de la aplicación hacia un diseño **moderno, funcional y
consistente** (densidad correcta, jerarquía tipográfica clara, estados hover/focus
explícitos, dark mode nativo) y, en paralelo, **separar el HTML (JSX) del CSS
(SCSS) y de la lógica (TS/hooks)** bajo una convención única y automatizable.

---

## 3. Decisión arquitectónica: opciones evaluadas

### Opción A — CSS Modules (`.module.scss`) + design tokens (RECOMENDADA)

Cada componente tiene su `Componente.tsx` (estructura + comportamiento) y su
`Componente.module.scss` (estilos scopados). Los estilos se apoyan en tokens
CSS (`--color-brand-500`, `--radius-md`, `--shadow-card`) definidos una sola vez.

- **Pros:** separación real y verificable; nombres de clase semánticos legibles
  en el JSX; sin colisiones (scope automático); theming y dark mode vía tokens;
  cero runtime; Vite lo soporta de forma nativa; los tests no dependen de clases.
- **Contras:** pérdida de la velocidad de las utility classes de Tailwind;
  migración de ~257 archivos (se ataca por fases, no en big-bang); los módulos
  SCSS no se "purgan" como Tailwind → el CSS crece (mitigación: módulos por
  componente, solo lo que se usa, y `cssModules` con `localsConvention`).
- **Complejidad:** media-alta (mecánica, no conceptual).

### Opción B — Híbrido: Tailwind + CSS Modules para componentes complejos

- **Pros:** migración incremental sin tocar todo; conserva Tailwind para one-offs.
- **Contras:** **dos sistemas de estilos conviviendo** = la peor opción a
  largo plazo; no cumple el objetivo "HTML separado del CSS"; ambigüedad sobre
  dónde vive cada estilo.
- **Complejidad:** baja al inicio, alta a largo plazo. **Descartada.**

### Opción C — SCSS global con convención BEM (sin módulos)

- **Pros:** clásico, legible, control total.
- **Contras:** namespace global → colisiones y acoplamiento entre componentes;
  refactor arriesgado; menos moderno que los módulos actuales.
- **Complejidad:** media. **Descartada** frente a A.

**Decisión: Opción A.** Es la única que entrega de forma verificable el objetivo
del operador (HTML separado de CSS/SCSS y TS) con el menor riesgo por archivo,
porque el scope de CSS Modules limita el impacto a un solo componente.

---

## 4. Arquitectura objetivo

### 4.1 Estructura de carpetas

```
src/
  styles/
    _tokens.scss        # Design tokens: colores, tipografía, espaciado, radios, sombras
    _base.scss          # Reset moderno, body, scrollbar, selección
    _themes.scss        # Tema claro/oscuro ([data-theme] o .dark) sobre tokens
    _mixins.scss        # Mixins reutilizables (focus-ring, truncate, etc.)
    index.scss          # Punto de entrada: tokens + base + themes
  layout/
    AppLayout.tsx / AppLayout.module.scss
    AppSidebar.tsx / AppSidebar.module.scss
    AppHeader.tsx / AppHeader.module.scss
  components/
    ui/
      button/
        Button.tsx
        Button.module.scss
      ...
  pages/
    dashboard/
      Home.tsx / Home.module.scss
      components/
        KpiCards.tsx / KpiCards.module.scss
  hooks/                # Lógica de datos extraída de las páginas (sin cambios de API)
  utils/                # Helpers compartidos (format.ts, etc.)
```

### 4.2 Design tokens (extraídos del `@theme` actual, sin romper marca)

```scss
// styles/_tokens.scss (extracto)
:root {
  --color-brand-500: #465fff;   // paleta existente TailAdmin
  --color-brand-600: #3641f5;
  --color-success-500: #12b76a;
  --color-error-500: #f04438;
  --color-warning-500: #f79009; // nuevo:ámbar semántico (hoy se usa amber-50 crudo)

  --radius-sm: 8px;
  --radius-md: 12px;   // tarjetas y controles
  --radius-lg: 16px;   // paneles y modales
  --radius-full: 9999px;

  --shadow-card: 0 1px 2px rgb(16 24 40 / 0.05), 0 1px 3px rgb(16 24 40 / 0.10);
  --shadow-pop: 0 12px 16px -4px rgb(16 24 40 / 0.08), 0 4px 6px -2px rgb(16 24 40 / 0.03);

  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px;

  --font-sans: "Outfit", system-ui, sans-serif; // fuente ya cargada
}
```

Dark mode: se conserva el mecanismo `.dark` del `ThemeContext` actual, pero las
variables se redefinen en `styles/_themes.scss` → **cero `dark:` variants inline**.

### 4.3 Convenciones

- **Nombres de clase:** BEM simplificado dentro del módulo (`kpiCard`, `kpiCard__value`, `kpiCard__icon--success`). El scope del módulo elimina prefijos largos.
- **JSX:** solo estructura + `className={styles.x}` + handlers. Cero estilos inline, cero SVG inline (iconos desde `src/icons` o un `Icon` unificado).
- **TS:** tipos, hooks de datos y helpers de dominio; nada de presentación.
- **Textos de UI:** pt-BR (política de tres niveles). **Nombres de código:** inglés.
- **Tests:** intactos (rol/texto). Prohibido consultar por clase en nuevos tests.

### 4.4 Patrón de referencia (piloto: KpiCards)

```tsx
// src/components/dashboard/KpiCards.tsx — solo estructura y datos
import styles from "./KpiCards.module.scss";
import { formatBrl } from "../../utils/format";

export default function KpiCards({ items, loading }: KpiCardsProps) {
  if (loading) return <div className={styles.grid}>{SKELS.map(...)}</div>;
  return (
    <div className={styles.grid}>
      {items.map((item) => (
        <article key={item.title} className={styles.card}>
          <span className={`${styles.cardIcon} ${styles[`cardIcon--${item.tone}`]}`}>
            {item.icon}
          </span>
          <div className={styles.cardBody}>
            <p className={styles.cardTitle}>{item.title}</p>
            <p className={styles.cardValue}>{item.value}</p>
            {item.subtitle && <p className={styles.cardSubtitle}>{item.subtitle}</p>}
          </div>
        </article>
      ))}
    </div>
  );
}
```

```scss
// src/components/dashboard/KpiCards.module.scss
.grid { display: grid; gap: var(--space-4); grid-template-columns: 1fr;
  @media (min-width: 640px) { grid-template-columns: repeat(2, 1fr); }
  @media (min-width: 1280px) { grid-template-columns: repeat(4, 1fr); } }

.card { display: flex; gap: var(--space-3); padding: var(--space-5);
  background: var(--color-surface); border: 1px solid var(--color-border);
  border-radius: var(--radius-md); box-shadow: var(--shadow-card);
  transition: box-shadow 150ms ease, transform 150ms ease;
  &:hover { box-shadow: var(--shadow-pop); } }
// ... tonos semánticos sobre tokens
```

---

## 5. Plan de migración por fases

| Fase | Entregable | Criterio de salida |
|---|---|---|
| **0. Fundaciones** | `sass-embedded` devDep; `src/styles/` (tokens/base/themes/mixins); `index.scss` reemplaza a `index.css`; utilidades compartidas (`utils/format.ts`); decisión de iconos | Build + tests verdes; app idéntica visualmente |
| **1. Shell + Dashboard (piloto visual)** | `AppLayout`, `AppSidebar`, `AppHeader`, `Backdrop` y `pages/dashboard/*` migrados a módulos SCSS; rediseño moderno del shell | Diff visual aprobado por el operador; tests verdes |
| **2. Design system UI** | `Button`, `Card/ComponentCard`, `Badge`, `Table/DataTable`, `Modal`, `Input`, `Switch`, `Alert` como pares `.tsx` + `.module.scss` | Todos los usos antiguos sustituidos; sin clases Tailwind en `ui/` |
| **3. Páginas de negocio** | Accounts, Incomes, Expenses, RecurringExpenses, ResidentUnits, Slips, Previsao, Users, UserProfile: extracción de lógica a hooks + estilos a módulos | Ningún archivo > 300 líneas de presentación; `fetch` manual → hooks TanStack Query |
| **4. Higiene** | Eliminación de código demo muerto; `index.css` eliminado; lint de "no Tailwind inline" como regla de equipo | Repo sin referencias a `ecommerce/`, `videos/`, páginas no ruteadas |

Cada fase se ejecuta en **rama dedicada** (`feat/visual-refresh-fase-N`), con
commits atómicos y `npx vitest run` como gate.

---

## 6. Riesgos y deuda técnica explícita

| Riesgo/Deuda | Impacto | Mitigación / Plan de pago |
|---|---|---|
| 25 archivos sin commitear en `main` | Refactor sobre trabajo sucio = pérdida o conflictos | **Bloqueante:** commitear o stash antes de la Fase 0 (decisión del operador) |
| CSS Modules no se purgan | Bundle CSS mayor (~10-20% en CSS) | Módulos estrictamente por componente; revisar tamaño en Fase 4 |
| Pérdida de velocidad Tailwind | Desarrollo más lento por componente | Tokens + mixins cubren el 80% de casos; documentar patrón en `ARCHITECTURE.md` |
| Convivencia temporal con Tailwind en Fases 0-2 | Dos sistemas conviviendo | Solo en fases intermedias; Fase 4 elimina Tailwind de `src/` (queda solo para lo que el operador decida conservar) |
| Librerías de terceros (ApexCharts, FullCalendar, Swiper) traen su propio CSS | Posible conflicto visual | Se mantendrá su CSS y se sobre-escribe desde tokens; se documenta en Fase 2 |

**Fuera de alcance:** backend, contratos de API, cambios de comportamiento de
negocio, nuevos módulos de dominio.

---

## 7. Decisiones pendientes del operador

1. **Alcance de la primera entrega:** ¿piloto shell+dashboard (recomendado) o migración completa?
2. **Identidad visual:** ¿consolidar la paleta azul actual como base del rediseño o definir paleta nueva?
3. **Código demo muerto:** ¿eliminar `ecommerce/`, `videos/`, páginas no ruteadas?
4. **Git:** ¿cómo proceder con los 25 archivos sin commitear antes de empezar?