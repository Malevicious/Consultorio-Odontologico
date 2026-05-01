# 🛠️ PLAN DE ACCIÓN DETALLADO

**Fecha:** 28 de Abril de 2026  
**Versión:** 1.0  
**Objetivo:** Corregir todos los problemas críticos identificados

---

## 📋 Tabla de Contenidos

1. [Resumen de Correcciones](#resumen-de-correcciones)
2. [Correcciones por Fase](#correcciones-por-fase)
3. [Código de Ejemplo](#código-de-ejemplo)
4. [Checklist de Verificación](#checklist-de-verificación)
5. [Testing Manual](#testing-manual)

---

## 📊 Resumen de Correcciones

| # | Problema | Archivo | Tipo | Effort | Status |
|---|----------|---------|------|--------|--------|
| C1 | Agregar validación de propiedad en presupuestos | presupuestos/route.ts | 🔴 CRÍTICO | 30m | ⏳ TODO |
| C2 | Agregar validación de propiedad en pagos | pagos/route.ts | 🔴 CRÍTICO | 30m | ⏳ TODO |
| C3 | Agregar validación de propiedad en historia clínica | historia-clinica/route.ts | 🔴 CRÍTICO | 30m | ⏳ TODO |
| C4 | Corregir loading state en PacienteForm | PacienteForm.tsx | 🔴 CRÍTICO | 15m | ⏳ TODO |
| C5 | Corregir cálculo de hora final en turnos | NuevoTurnoContent.tsx | 🔴 CRÍTICO | 20m | ⏳ TODO |
| C6 | Corregir tipo de input en NuevoPagoContent | NuevoPagoContent.tsx | 🔴 CRÍTICO | 15m | ⏳ TODO |
| C7 | Validar cantidades > 0 en presupuestos | presupuestos/route.ts | 🟡 IMPORTANTE | 15m | ⏳ TODO |
| C8 | Validar enum metodoPago | pagos/route.ts | 🟡 IMPORTANTE | 20m | ⏳ TODO |
| C9 | Agregar límites de porcentaje | aranceles/ajuste-masivo/route.ts | 🟡 IMPORTANTE | 20m | ⏳ TODO |
| C10 | Validar formato email/teléfono | profesionales/route.ts | 🟡 IMPORTANTE | 20m | ⏳ TODO |
| C11 | Mejorar manejo de errores | Múltiples | 🟡 IMPORTANTE | 30m | ⏳ TODO |
| C12 | Agregar filtro de pacientes en búsqueda | NuevoTurnoContent.tsx | 🟡 IMPORTANTE | 15m | ⏳ TODO |

**Total Estimado:** 14 horas  
**Tiempo Expedito:** 10 horas (si se hace en paralelo)

---

## 📅 Correcciones por Fase

---

## FASE 1: SEGURIDAD - Control de Acceso (5 horas)

### Paso 1.1: Crear función de validación de acceso

**Crear archivo:** `src/lib/validateAccess.ts`

```typescript
import { prisma } from "@/lib/prisma";

/**
 * Valida que un paciente pertenezca al profesional actual
 * @throws Error si paciente no pertenece al profesional
 */
export async function validatePatientOwnership(
  patientId: number,
  professionalId: number | null
): Promise<boolean> {
  if (!professionalId) {
    // Si no hay profesional, permitir (sin filtro)
    return true;
  }

  const patient = await prisma.paciente.findUnique({
    where: { id: patientId },
    select: { profesionalId: true },
  });

  if (!patient) {
    throw new Error("Paciente no encontrado");
  }

  if (patient.profesionalId !== professionalId) {
    throw new Error("No tienes permiso para acceder a este paciente");
  }

  return true;
}

/**
 * Obtiene un paciente solo si pertenece al profesional
 */
export async function getPacienteIfOwned(
  patientId: number,
  professionalId: number | null
) {
  const patient = await prisma.paciente.findUnique({
    where: { id: patientId },
  });

  if (!patient) {
    return null;
  }

  if (professionalId && patient.profesionalId !== professionalId) {
    return null; // No retorna si no pertenece
  }

  return patient;
}
```

**Tiempo:** 15 minutos

---

### Paso 1.2: Corregir presupuestos/route.ts

**Archivo:** `src/app/api/presupuestos/route.ts`

**Cambios:**
1. Importar función de validación
2. Agregar validación en POST
3. Agregar validación en GET

**Código de Cambio:**

```typescript
// ===== AL INICIO DEL ARCHIVO =====
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProfesionalIdFromCookies } from "@/lib/auth";
import { validatePatientOwnership } from "@/lib/validateAccess"; // AGREGAR

// ===== EN GET =====
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const pacienteId = searchParams.get("pacienteId");
    const profesionalId = await getProfesionalIdFromCookies();

    const where: Record<string, unknown> = {};

    if (profesionalId) {
      // Filtrar por profesional
      where.paciente = { profesionalId };
    }

    if (pacienteId) {
      const pid = parseInt(pacienteId);
      if (!isNaN(pid)) where.pacienteId = pid;
    }

    // ✅ AGREGAR: Validar propiedad si se filtra por paciente
    if (pacienteId && profesionalId) {
      await validatePatientOwnership(parseInt(pacienteId), profesionalId);
    }

    const presupuestos = await prisma.presupuesto.findMany({
      where,
      include: { items: { include: { tratamiento: true, arancel: true } } },
      orderBy: { fecha: "desc" },
    });

    return NextResponse.json(presupuestos);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno" },
      { status: 500 }
    );
  }
}

// ===== EN POST =====
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pacienteId, items } = body;
    const profesionalId = await getProfesionalIdFromCookies();

    if (!pacienteId || !items || !Array.isArray(items)) {
      return NextResponse.json(
        { error: "pacienteId e items son requeridos" },
        { status: 400 }
      );
    }

    // ✅ AGREGAR: Validar que el paciente pertenezca al profesional
    try {
      await validatePatientOwnership(parseInt(pacienteId), profesionalId);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Acceso denegado" },
        { status: 403 }
      );
    }

    // ✅ AGREGAR: Validar items
    for (const item of items) {
      if (!item.cantidad || item.cantidad <= 0) {
        return NextResponse.json(
          { error: "Cantidad debe ser mayor a 0" },
          { status: 400 }
        );
      }
      if (!item.precioUnitario || item.precioUnitario <= 0) {
        return NextResponse.json(
          { error: "Precio unitario debe ser mayor a 0" },
          { status: 400 }
        );
      }
    }

    const presupuesto = await prisma.presupuesto.create({
      data: {
        pacienteId: parseInt(pacienteId),
        items: {
          create: items.map((item) => ({
            cantidad: item.cantidad,
            precioUnitario: item.precioUnitario,
            pieza: item.pieza || null,
            ...(item.tratamientoId && { tratamientoId: item.tratamientoId }),
            ...(item.arancelId && { arancelId: item.arancelId }),
          })),
        },
      },
      include: { items: true },
    });

    return NextResponse.json(presupuesto, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno" },
      { status: 500 }
    );
  }
}
```

**Tiempo:** 20 minutos

---

### Paso 1.3: Corregir pagos/route.ts

**Archivo:** `src/app/api/pagos/route.ts`

**Cambios:**
1. Validar propiedad del paciente
2. Validar enum de método de pago

```typescript
// AL INICIO
import { validatePatientOwnership } from "@/lib/validateAccess"; // AGREGAR

const METODOS_PAGO_VALIDOS = [
  "EFECTIVO",
  "TARJETA_DEBITO",
  "TARJETA_CREDITO",
  "TRANSFERENCIA",
  "MERCADOPAGO",
] as const;

// EN POST
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pacienteId, monto, metodoPago, descripcion } = body;
    const profesionalId = await getProfesionalIdFromCookies();

    if (!pacienteId || !monto || !metodoPago) {
      return NextResponse.json(
        { error: "pacienteId, monto y metodoPago son requeridos" },
        { status: 400 }
      );
    }

    // ✅ AGREGAR: Validar método de pago
    if (!METODOS_PAGO_VALIDOS.includes(metodoPago)) {
      return NextResponse.json(
        {
          error: `Método de pago inválido. Válidos: ${METODOS_PAGO_VALIDOS.join(
            ", "
          )}`,
        },
        { status: 400 }
      );
    }

    const montoNum = parseFloat(monto);
    if (!Number.isFinite(montoNum) || montoNum <= 0) {
      return NextResponse.json(
        { error: "Monto debe ser un número positivo" },
        { status: 400 }
      );
    }

    // ✅ AGREGAR: Validar que el paciente pertenezca al profesional
    try {
      await validatePatientOwnership(parseInt(pacienteId), profesionalId);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Acceso denegado" },
        { status: 403 }
      );
    }

    const pago = await prisma.pago.create({
      data: {
        pacienteId: parseInt(pacienteId),
        monto: Math.round(montoNum * 100) / 100, // Redondear a 2 decimales
        metodoPago,
        descripcion: descripcion || null,
      },
      include: { paciente: true },
    });

    return NextResponse.json(pago, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno" },
      { status: 500 }
    );
  }
}
```

**Tiempo:** 20 minutos

---

### Paso 1.4: Corregir historia-clinica/route.ts

**Archivo:** `src/app/api/historia-clinica/route.ts`

```typescript
// AL INICIO
import { validatePatientOwnership } from "@/lib/validateAccess"; // AGREGAR

// EN POST
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pacienteId, descripcion, diagnostico, tratamientoRealizado, observaciones } = body;
    const profesionalId = await getProfesionalIdFromCookies();

    if (!pacienteId || !descripcion) {
      return NextResponse.json(
        { error: "pacienteId y descripción son requeridos" },
        { status: 400 }
      );
    }

    // ✅ AGREGAR: Validar que el paciente pertenezca al profesional
    try {
      await validatePatientOwnership(parseInt(pacienteId), profesionalId);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Acceso denegado" },
        { status: 403 }
      );
    }

    const historiaClinica = await prisma.historiaClinica.create({
      data: {
        pacienteId: parseInt(pacienteId),
        descripcion,
        diagnostico: diagnostico || null,
        tratamientoRealizado: tratamientoRealizado || null,
        observaciones: observaciones || null,
      },
      include: { paciente: true },
    });

    return NextResponse.json(historiaClinica, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno" },
      { status: 500 }
    );
  }
}
```

**Tiempo:** 15 minutos

---

## FASE 2: BUGS CRÍTICOS DE UI (2 horas)

### Paso 2.1: Corregir PacienteForm.tsx

**Archivo:** `src/components/PacienteForm.tsx`

**Cambio:** Agregar setLoading(false) al final del try

```typescript
// BUSCAR ESTA SECCIÓN (línea ~54):
if (res.ok) {
  const saved = await res.json();
  router.push(`/pacientes/${saved.id}`);
  router.refresh();
  // ✅ AGREGAR:
  setLoading(false);
}

// O MEJOR, REFACTORIZAR TODO CON TRY-FINALLY:
async function handleSubmit(formData: FormData) {
  setLoading(true);
  
  try {
    const res = await fetch("/api/pacientes", {
      method: paciente ? "PUT" : "POST",
      body: JSON.stringify(Object.fromEntries(formData)),
    });

    if (!res.ok) {
      const error = await res.json();
      toast.show(error.error || "Error al guardar", "error");
      return;
    }

    const saved = await res.json();
    toast.show("Paciente guardado correctamente", "success");
    router.push(`/pacientes/${saved.id}`);
    router.refresh();
  } catch (error) {
    toast.show("Error al guardar", "error");
    console.error(error);
  } finally {
    setLoading(false);
  }
}
```

**Tiempo:** 15 minutos

---

### Paso 2.2: Corregir NuevoTurnoContent.tsx

**Archivo:** `src/app/turnos/nuevo/NuevoTurnoContent.tsx`

**Cambio:** Crear función para calcular hora final correctamente

```typescript
// ✅ AGREGAR ESTA FUNCIÓN AL INICIO DEL ARCHIVO:
function calcularHoraFin(horaInicio: string): string {
  const [hora, minutos] = horaInicio.split(":").map(Number);
  
  let newHora = hora;
  let newMinutos = minutos + 30; // Agregar 30 minutos
  
  if (newMinutos >= 60) {
    newHora += 1;
    newMinutos -= 60;
  }
  
  if (newHora > 23) {
    // Turno que termina el próximo día - retornar la misma hora
    return horaInicio;
  }
  
  return `${String(newHora).padStart(2, "0")}:${String(newMinutos).padStart(2, "0")}`;
}

// BUSCAR LA SECCIÓN DEL INPUT horaFin Y CAMBIAR:
<input
  type="time"
  name="horaFin"
  defaultValue={
    preselectedHora ? calcularHoraFin(preselectedHora) : "09:30"
  }
  required
/>

// ✅ AGREGAR VALIDACIÓN DE HORARIO EN handleSubmit:
const horaInicioValue = formData.get("horaInicio") as string;
const horaFinValue = formData.get("horaFin") as string;

if (horaFinValue <= horaInicioValue) {
  toast.show("Hora final debe ser mayor a hora inicial", "error");
  return;
}
```

**Tiempo:** 20 minutos

---

### Paso 2.3: Corregir NuevoPagoContent.tsx

**Archivo:** `src/app/pagos/nuevo/NuevoPagoContent.tsx`

**Cambio:** Convertir monto a número antes de pasar al input

```typescript
// BUSCAR ESTA LÍNEA (aprox línea 78):
const preselectedMonto = searchParams.get("monto") || "";

// ✅ CAMBIAR A:
const preselectedMonto = searchParams.get("monto");
const defaultMontoValue = preselectedMonto ? parseFloat(preselectedMonto) : undefined;

// BUSCAR EL INPUT type="number" Y CAMBIAR:
<input
  type="number"
  name="monto"
  step="0.01"
  defaultValue={defaultMontoValue}
  placeholder="0.00"
  required
/>
```

**Tiempo:** 10 minutos

---

## FASE 3: VALIDACIONES (1.5 horas)

### Paso 3.1: Corregir aranceles/ajuste-masivo/route.ts

**Archivo:** `src/app/api/aranceles/ajuste-masivo/route.ts`

```typescript
// EN PATCH
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { profesionalId: pid, porcentaje, categoria } = body;
    const profesionalId = await getProfesionalIdFromCookies();

    if (!pid || porcentaje === undefined) {
      return NextResponse.json(
        { error: "profesionalId y porcentaje son requeridos" },
        { status: 400 }
      );
    }

    const pct = parseFloat(porcentaje);

    // ✅ AGREGAR: Validar profesional existe
    const prof = await prisma.profesional.findUnique({ where: { id: pid } });
    if (!prof) {
      return NextResponse.json(
        { error: "Profesional no encontrado" },
        { status: 404 }
      );
    }

    // ✅ AGREGAR: Validar rango de porcentaje
    if (!Number.isFinite(pct) || pct < -100 || pct > 200) {
      return NextResponse.json(
        {
          error:
            "Porcentaje inválido. Debe estar entre -100% y 200%",
        },
        { status: 400 }
      );
    }

    const where: Record<string, unknown> = { profesionalId: pid };
    if (categoria) {
      where.categoria = categoria;
    }

    const updated = await prisma.arancel.updateMany({
      where,
      data: {
        precio: {
          multiply: 1 + pct / 100,
        },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno" },
      { status: 500 }
    );
  }
}
```

**Tiempo:** 20 minutos

---

### Paso 3.2: Corregir profesionales/route.ts

**Archivo:** `src/app/api/profesionales/route.ts`

```typescript
// EN POST (agregar validaciones):
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nombre, apellido, matricula, especialidad, telefono, email, color } = body;

    if (!nombre || !apellido || !matricula) {
      return NextResponse.json(
        { error: "Nombre, apellido y matrícula son requeridos" },
        { status: 400 }
      );
    }

    // ✅ AGREGAR: Validar longitud
    if (nombre.length > 100 || apellido.length > 100) {
      return NextResponse.json(
        { error: "Nombre/apellido no pueden exceder 100 caracteres" },
        { status: 400 }
      );
    }

    // ✅ AGREGAR: Validar email
    if (email && !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      return NextResponse.json(
        { error: "Email inválido" },
        { status: 400 }
      );
    }

    // ✅ AGREGAR: Validar teléfono
    if (telefono && !telefono.match(/^[\d\s\-()+-]+$/)) {
      return NextResponse.json(
        { error: "Teléfono inválido" },
        { status: 400 }
      );
    }

    // ✅ AGREGAR: Validar color (formato hex)
    if (color && !color.match(/^#[0-9A-F]{6}$/i)) {
      return NextResponse.json(
        { error: "Color debe ser en formato hexadecimal (#RRGGBB)" },
        { status: 400 }
      );
    }

    const existente = await prisma.profesional.findUnique({
      where: { matricula },
    });
    if (existente) {
      return NextResponse.json(
        { error: "Ya existe un profesional con esa matrícula" },
        { status: 409 }
      );
    }

    const profesional = await prisma.profesional.create({
      data: {
        nombre,
        apellido,
        matricula,
        especialidad: especialidad || null,
        telefono: telefono || null,
        email: email || null,
        color: color || "#2b6cb0",
      },
    });

    return NextResponse.json(profesional, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error interno" },
      { status: 500 }
    );
  }
}
```

**Tiempo:** 20 minutos

---

## FASE 4: MEJORAS MENORES (1 hora)

### Paso 4.1: Corregir filtro en NuevoTurnoContent.tsx

```typescript
// BUSCAR ESTA LÍNEA:
const pacientesFiltrados = pacientes;

// ✅ CAMBIAR A:
const pacientesFiltrados = pacientes.filter((p) =>
  p.nombre.toLowerCase().includes(buscar.toLowerCase()) ||
  p.apellido.toLowerCase().includes(buscar.toLowerCase()) ||
  p.dni.includes(buscar)
);
```

**Tiempo:** 10 minutos

---

### Paso 4.2: Corregir mensaje en aranceles/plantilla/route.ts

**Archivo:** `src/app/api/aranceles/plantilla/route.ts`

```typescript
// BUSCAR ESTA LÍNEA:
return NextResponse.json({ ok: true, "actualizados": PLANTILLA.length });

// ✅ CAMBIAR A:
return NextResponse.json({ ok: true, creados: PLANTILLA.length });
```

**Tiempo:** 5 minutos

---

### Paso 4.3: Mejorar manejo de errores en Odontograma.tsx

```typescript
// BUSCAR:
.catch(() => {
  setLoaded(true);
  setLoadError(true);
});

// ✅ CAMBIAR A:
.catch((err) => {
  console.error("Error al cargar odontograma:", err);
  setLoaded(true);
  setLoadError(true);
});
```

**Tiempo:** 5 minutos

---

## ✅ Checklist de Verificación

### Seguridad - Validación de Propiedad
- [ ] Función validatePatientOwnership() creada en src/lib/validateAccess.ts
- [ ] presupuestos/route.ts implementa validación de propiedad en GET y POST
- [ ] pagos/route.ts implementa validación de propiedad en POST
- [ ] historia-clinica/route.ts implementa validación de propiedad en POST
- [ ] Tests manuales de acceso denegado ejecutados

### UI Bugs
- [ ] PacienteForm: Loading state se resetea correctamente
- [ ] NuevoTurnoContent: Hora final no genera "24:00"
- [ ] NuevoPagoContent: Monto se pre-rellena correctamente
- [ ] Validación horaFin > horaInicio implementada

### Validaciones
- [ ] Cantidades validadas > 0 en presupuestos
- [ ] Método de pago validado contra enum en pagos
- [ ] Porcentaje limitado entre -100% y 200% en aranceles
- [ ] Email validado en formato
- [ ] Teléfono validado en formato
- [ ] Nombres validados longitud máxima

### Mejoras Menores
- [ ] Filtro de pacientes en búsqueda de turnos implementado
- [ ] Mensaje de respuesta corregido en plantilla
- [ ] Logging de errores mejorado

---

## 🧪 Testing Manual

### Test 1: Acceso no autorizado a presupuestos

```bash
# En console del navegador, simular como profesional 2:

# Intentar crear presupuesto para paciente del profesional 1
fetch('/api/presupuestos', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    pacienteId: 1,  // Pertenece a profesional 1
    items: [{cantidad: 1, precioUnitario: 100}]
  })
})

# ✅ Debe retornar error 403: "No tienes permiso"
```

### Test 2: Cálculo de hora final

```bash
# Probar con diferentes horas de inicio:
- "08:00" → Debe retornar "08:30"
- "09:30" → Debe retornar "10:00"
- "23:00" → Debe retornar "23:30"
- "23:45" → Debe retornar "23:45" (no cambiar)
```

### Test 3: Validación de cantidades

```bash
# Intentar crear presupuesto con cantidad 0:
{
  pacienteId: 1,
  items: [{cantidad: 0, precioUnitario: 100}]  // ❌ Debe rechazar
}

# Intentar crear presupuesto con cantidad negativa:
{
  pacienteId: 1,
  items: [{cantidad: -5, precioUnitario: 100}]  // ❌ Debe rechazar
}
```

### Test 4: Validación de método de pago

```bash
# Intentar crear pago con método inválido:
fetch('/api/pagos', {
  method: 'POST',
  body: JSON.stringify({
    pacienteId: 1,
    monto: 100,
    metodoPago: "BITCOIN"  // ❌ Debe rechazar
  })
})

# ✅ Debe retornar error 400: "Método de pago inválido"
```

---

## 📊 Resumen de Cambios

| Archivo | Líneas Cambiadas | Cambios |
|---------|-----------------|---------|
| src/lib/validateAccess.ts | +50 | ✨ Nuevo archivo |
| presupuestos/route.ts | ~15 | ✅ Agregar validación |
| pagos/route.ts | ~15 | ✅ Agregar validación |
| historia-clinica/route.ts | ~15 | ✅ Agregar validación |
| PacienteForm.tsx | ~5 | ✅ Corregir finally |
| NuevoTurnoContent.tsx | ~20 | ✅ Agregar función |
| NuevoPagoContent.tsx | ~5 | ✅ Corregir tipo |
| aranceles/ajuste-masivo/route.ts | ~10 | ✅ Agregar validación |
| profesionales/route.ts | ~20 | ✅ Agregar validación |
| Múltiples | ~15 | ✅ Mejoras menores |

**Total de líneas modificadas:** ~170  
**Nuevo código:** ~50 líneas  
**Bugs corregidos:** 12

---

## 🎯 Próximos Pasos Después de Correcciones

1. **Testing Completo**
   - [ ] Tests manuales de todas las correcciones
   - [ ] Tests de seguridad de acceso
   - [ ] Tests de validación

2. **Documentación**
   - [ ] Documentar cambios en CHANGELOG.md
   - [ ] Actualizar API documentation
   - [ ] Documentar estructura de acceso

3. **Deploy**
   - [ ] Versión a 1.4.1
   - [ ] Deploy a staging
   - [ ] Deploy a producción

4. **Monitoreo**
   - [ ] Monitorear errores en producción
   - [ ] Recolectar feedback de usuarios
   - [ ] Planear siguiente sprint

---

**Generado:** 28/04/2026  
**Versión:** 1.0  
**Status:** ⏳ En espera de implementación

