# 🦷 Consultorio Odontológico v1.4.0

Sistema de gestión integral para consultorios odontológicos.

**Autor:** Franco Collazzo  
**Licencia:** MIT — Copyright © 2026 Franco Collazzo  
**Versión:** 1.4.0

---

## Características

### 9 Módulos

- **Dashboard** — Panel con estadísticas en tiempo real: ingresos del día y del mes, comparación con mes anterior, ausentismo del mes, pacientes inactivos (sin turno en 90 días), acciones rápidas y próximos turnos con enlace directo
- **Pacientes** — CRUD completo con ficha detallada. Incluye:
  - Estado de cuenta (presupuestado solo de estados activos / pagado / saldo)
  - Sección de presupuestos con botón "Registrar pago" directo
  - 4 acciones rápidas: Turno, Consulta, Presupuesto, Pago
  - Paginación (25 por página)
- **Agenda / Turnos** — Vista diaria 08:00–20:00, franjas de 30 min, 6 estados, colores por profesional. Incluye:
  - Creación de **turnos recurrentes** (semanal/quincenal/mensual, hasta 52 repeticiones)
  - Resumen de creados vs. conflictos de horario al crear recurrentes
  - Cambio rápido de estado con toast de confirmación
  - Nota rápida a Historia Clínica directamente desde el turno
  - Botón "Eliminar" con modal de confirmación (no usa alert nativo)
  - Navegación hacia atrás preserva el filtro de fecha de la agenda
- **Historia Clínica** — Registros por consulta (descripción, diagnóstico, tratamiento, observaciones). Paginación de 20 registros por página
- **Tratamientos** — Catálogo de prestaciones con precios y duración
- **Aranceles** — Lista de precios personalizada por profesional, agrupada en 8 categorías (Odontopediatría, Operatoria, Periodoncia, Cirugías, Endodoncia, Prótesis, Ortodoncia, General). Incluye:
  - Plantilla estándar de 99 prestaciones
  - Edición inline de precio con un click
  - Buscador en tiempo real por nombre
  - Ajuste masivo de precios por porcentaje (por categoría o total)
  - Copia de lista entre profesionales
  - Exportar / imprimir lista en PDF
  - Historial de cambios de precio por ítem
- **Presupuestos** — Ítems vinculados a tratamientos y piezas dentales. Incluye:
  - Botón **"Registrar pago"** directo por presupuesto (pre-rellena monto)
  - Filtro por estado y rango de fechas
  - Paginación (10 por página)
- **Pagos** — 5 métodos de pago (Efectivo, Débito, Crédito, Transferencia, MercadoPago). Incluye:
  - Totales del día y del mes en el encabezado
  - Filtro por rango de fechas
  - Paginación (20 por página)
  - Pre-relleno de monto al venir desde un presupuesto
  - Búsqueda de paciente con debounce (sin cargar toda la lista)
- **Profesionales** — Gestión con matrícula, especialidad, contacto y color para la agenda. Confirmación de desactivación con modal propio.

### Features Especiales

- **Odontograma Visual** — SVG interactivo, 32 dientes (FDI), 5 caras por diente, 7 estados clínicos
- **Búsqueda Rápida Global (Ctrl+K)** — Busca pacientes, turnos y profesionales en tiempo real
- **Multi-profesional** — Filtrado de datos por profesional activo, selector en header
- **Toast de confirmación** — Notificaciones con animación de entrada/salida en todas las operaciones de guardado, eliminación y cambio de estado
- **Modal de confirmación** — Reemplaza `window.confirm` en todos los flujos de eliminación/desactivación (`ConfirmModal`)
- **Búsqueda de pacientes con debounce** — Llama a la API con `?buscar=` después de 300ms. No carga la lista completa
- **Dashboard resiliente** — `Promise.allSettled` con fallback a 0: un error de BD no rompe toda la página
- **Comparativa mensual ajustada** — Compara los primeros N días del mes anterior (mismo período), no el mes completo
- **`getProfesionalActivo` cacheado** — Usa `React.cache()` para no releer la cookie múltiples veces en el mismo request
- **Turnos recurrentes** — Creación masiva de turnos con recurrencia configurable
- **Estado de cuenta por paciente** — Resumen financiero (presupuestado vs. pagado vs. saldo)
- **Indicadores de gestión** — Dashboard con variación mensual de ingresos y métricas de ausentismo

## Stack Tecnológico

| Tecnología | Versión |
|-----------|---------|
| Next.js | 16.1.7 (Turbopack) |
| TypeScript | 5.x |
| Tailwind CSS | 4.x |
| Prisma | 7.5 |
| SQLite | via better-sqlite3 |

## Instalación

```bash
# Clonar e instalar dependencias
cd consultorio-odontologico
npm install

# Generar cliente Prisma y crear base de datos
npx prisma generate
npx prisma migrate deploy

# Iniciar en desarrollo
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

## Estructura del Proyecto

```
src/
├── app/              # Páginas y API routes (Next.js App Router)
│   ├── api/          # Endpoints REST
│   ├── pacientes/    # CRUD pacientes
│   ├── turnos/       # Agenda de turnos
│   ├── historia-clinica/
│   ├── tratamientos/
│   ├── aranceles/    # Lista de precios por profesional
│   ├── presupuestos/
│   ├── pagos/
│   └── profesionales/
├── components/       # Componentes reutilizables (incluye Skeleton)
├── context/          # Toast provider (notificaciones globales)
├── generated/prisma/ # Cliente Prisma generado
└── lib/              # Utilidades (prisma client, auth, helpers, constants)
prisma/
├── schema.prisma     # Esquema de base de datos (10 modelos)
└── migrations/       # Migraciones SQLite
```

## Base de Datos

10 modelos: `Profesional`, `Paciente`, `Turno`, `HistoriaClinica`, `Tratamiento`, `Arancel`, `ArancelHistorial`, `Presupuesto`, `PresupuestoItem`, `Pago`, `Odontograma`

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run start` | Servidor de producción |
| `npm run lint` | Lint con ESLint |

## Changelog

### v1.4.0
- **Bug fix:** paciente preseleccionado vía `?pacienteId=X` ahora aparece visible en el selector después del refactor de debounce (Nueva Consulta y Nuevo Presupuesto)
- **Editar / Eliminar Historia Clínica** — Edición y borrado inline de registros con confirmación modal (`HistoriaClinicaList` + API PATCH/DELETE `/api/historia-clinica/[id]`)
- **Cambio de estado de Presupuesto** — Dropdown inline en la lista y en la ficha del paciente (`PresupuestoEstadoSelect` + API PATCH `/api/presupuestos/[id]`)
- **Filtro / búsqueda en Historia Clínica** — Formulario de búsqueda por texto (descripción, diagnóstico, tratamiento); paginación preserva el término buscado
- **Error boundary global** — `src/app/error.tsx` captura excepciones no manejadas en rutas servidor/cliente y muestra botón "Reintentar"
- **Cookie `profesionalId` firmada con HMAC-SHA256** — Previene manipulación del valor para acceder a datos de otro profesional; clave en `.env.local`; cookies sin firma aún se aceptan durante la transición
- **`min="0.01"` en todos los campos de precio** — Aranceles (formulario nuevo + edición inline), Tratamientos, Nuevo Presupuesto (ítem)
- **Advertencia de cambios no guardados en Odontograma** — `beforeunload` listener activo cuando `dirty=true`; el navegador muestra diálogo nativo al intentar cerrar/navegar
- **Gráfico de ingresos en Dashboard** — Barras de los últimos 6 meses con recharts (`IngresosChart`); eje Y formateado en miles, tooltip en pesos

### v1.3.0
- Historia Clínica con paginación (20 registros/pág)
- Búsqueda de pacientes con debounce en Nuevo Presupuesto y Nueva Consulta (no carga lista completa)
- `loading.tsx` — skeleton genérico en todas las rutas durante la carga de servidor
- Validación de solapamiento de turnos en API — devuelve 409 si hay conflicto de horario para el mismo profesional
- `min="0.01"` en campo monto de nuevo pago (impide registrar pagos de $0)
- Odontograma con estado de error visible: muestra mensaje y botón “Reintentar” si falla la carga; error visible si falla el guardado
- Búsqueda global (Ctrl+K) incluye Presupuestos e Historia Clínica
- Ficha de paciente: enlace “Ver todos” en sección Presupuestos
- Corrección de zona horaria en todas las fechas mostradas (`timeZone: "UTC"`) — evita mostrar el día anterior en clientes UTC-3

### v1.2.0
- `ConfirmModal` — reemplaza `window.confirm` en eliminaciones y desactivaciones (pacientes, turnos, aranceles, tratamientos, profesionales)
- Toast con animación suave de entrada (slide-up + fade-in) y salida (fade-out)
- Paginación en Presupuestos (10/pág)
- Estado de cuenta: saldo calculado solo sobre presupuestos activos (APROBADO / EN_CURSO / COMPLETADO)
- Dashboard: comparativa mensual ajustada al mismo período del mes anterior
- Dashboard: `Promise.allSettled` — resiliente a fallos de BD parciales  
- Búsqueda de pacientes con debounce 300ms (no carga lista completa) en Turno y Pago nuevo
- Turnos recurrentes: muestra resumen de creados vs. conflictos de horario
- Navegación de regreso en turnos usa `router.back()` — preserva filtros de la agenda
- `getProfesionalActivo` envuelto en `React.cache()` — evita releer la cookie por request

### v1.1.0
- Estado de cuenta por paciente (saldo, presupuestado vs. pagado)
- Turnos recurrentes (semanal / quincenal / mensual)
- Toast de confirmación global en todas las operaciones
- "Registrar pago directo" desde presupuestos con pre-relleno de monto
- Dashboard mejorado: ingresos del mes vs. anterior, ausentismo, pacientes inactivos
- Filtro por rango de fechas en Pagos y Presupuestos
- Paginación en Pacientes (25/pág) y Pagos (20/pág)
- Nota rápida a Historia Clínica desde el detalle de turno
- Indicadores de ausentismo y pacientes sin turno ≥90 días
- Constantes compartidas para categorías de aranceles (`lib/constants.ts`)
- Manejo de errores mejorado en todos los componentes cliente
- Nuevo botón de acción "Presupuesto" en ficha de paciente
- Fix null-safety en items de presupuesto (tratamiento OR arancel)
- Fix TypeScript en ajuste-masivo de aranceles

## Licencia

MIT License — Copyright © 2026 Franco Collazzo. Ver [LICENSE](LICENSE) para más detalles.
