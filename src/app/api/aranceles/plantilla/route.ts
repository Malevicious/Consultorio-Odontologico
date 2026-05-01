import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CategoriaArancel } from "@/generated/prisma/enums";

const PLANTILLA: { nombre: string; categoria: CategoriaArancel }[] = [
  // ODONTOPEDIATRÍA
  { nombre: "Enseñanza de higiene", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  { nombre: "Pulpotomía c/ formocresol", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  { nombre: "Necrosis c/pasta lentamente reabsorbible", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  { nombre: "Eliminación de caries + IV", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  { nombre: "IV en primer molar permanente", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  { nombre: "Massler", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  { nombre: "Extracción caduco simple", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  { nombre: "Extracción caduco c/ tópico", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  { nombre: "Mantenedor de espacio", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  { nombre: "Plano inclinado removible", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  { nombre: "Desgaste selectivo mordida cruzada", categoria: CategoriaArancel.ODONTOPEDIATRIA },
  // OPERATORIA
  { nombre: "Flúor sachets", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Fluortopicación", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Ionómero de Vidrio para cuellito gingival", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Resina Compuesta para cuellito gingival", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Sellantes resinosos", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "RC chica", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "RC media", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "RC grande", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "RC extragrande", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Corona ceramo-metálica", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Corona metálica", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Corona zirconia/disilicato", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Corona ceramage", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Corona CM a perno", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Incrustación metálica", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Incrustación ceramage", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Incrustación cerámica", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Incrustación ceromero", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Carilla resina", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Carilla ceramage", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Carilla cerámica", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Provisorio acrílico", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Perno metálico uniradicular", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Perno metálico pasante", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Perno fibra de vidrio", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Re-cementado incrustación", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Re-cementado corona", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Re-cementado puente fijo", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Póntico CM", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Póntico M", categoria: CategoriaArancel.OPERATORIA },
  { nombre: "Póntico Z", categoria: CategoriaArancel.OPERATORIA },
  // PERIODONCIA
  { nombre: "Detartraje y profilaxis", categoria: CategoriaArancel.PERIODONCIA },
  { nombre: "Detartraje y profilaxis en 2 sesiones", categoria: CategoriaArancel.PERIODONCIA },
  { nombre: "Profilaxis", categoria: CategoriaArancel.PERIODONCIA },
  { nombre: "Raspado y alisado unitario", categoria: CategoriaArancel.PERIODONCIA },
  { nombre: "Raspado y alisado por cuadrante", categoria: CategoriaArancel.PERIODONCIA },
  { nombre: "Tratamiento gingivitis (diagnóstico y educación)", categoria: CategoriaArancel.PERIODONCIA },
  { nombre: "Microcirugía c/ biomateriales", categoria: CategoriaArancel.PERIODONCIA },
  // CIRUGÍA
  { nombre: "Extracción simple", categoria: CategoriaArancel.CIRUGIA },
  { nombre: "Extracción c/ odontosección", categoria: CategoriaArancel.CIRUGIA },
  { nombre: "Extracción a colgajo", categoria: CategoriaArancel.CIRUGIA },
  { nombre: "Tratamiento de alveolitis", categoria: CategoriaArancel.CIRUGIA },
  { nombre: "Extracción terceros molares erupcionados", categoria: CategoriaArancel.CIRUGIA },
  { nombre: "Extracción terceros molares semi-erupcionados", categoria: CategoriaArancel.CIRUGIA },
  { nombre: "Extracción terceros molares retenidos", categoria: CategoriaArancel.CIRUGIA },
  { nombre: "Frenectomía", categoria: CategoriaArancel.CIRUGIA },
  { nombre: "Descubierta", categoria: CategoriaArancel.CIRUGIA },
  // ENDODONCIA
  { nombre: "Anteriores", categoria: CategoriaArancel.ENDODONCIA },
  { nombre: "Apertura y sedación (urgencia)", categoria: CategoriaArancel.ENDODONCIA },
  { nombre: "Re-tratamiento", categoria: CategoriaArancel.ENDODONCIA },
  // PRÓTESIS
  { nombre: "Completa", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Parcial acrílico", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Parcial cromo-cobalto", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Flexible 1 pieza", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Flexible +3 piezas", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Transitoria acrílico (2-3 piezas)", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Rebasado clínico", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Rebasado de laboratorio", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Agregado de piezas nuevas", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Agregado de ganchos labrados", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Fractura/reparación clínica", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Fractura/reparación laboratorio (malla)", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Cambio de piezas de cromo viejo", categoria: CategoriaArancel.PROTESIS },
  { nombre: "Prótesis provisoria tipo adhesiva (cementada)", categoria: CategoriaArancel.PROTESIS },
  // ORTODONCIA
  { nombre: "Instalación metálica", categoria: CategoriaArancel.ORTODONCIA },
  { nombre: "Instalación zirconia", categoria: CategoriaArancel.ORTODONCIA },
  { nombre: "Instalación clase III", categoria: CategoriaArancel.ORTODONCIA },
  { nombre: "Controles", categoria: CategoriaArancel.ORTODONCIA },
  { nombre: "Tratamiento ya empezado", categoria: CategoriaArancel.ORTODONCIA },
  { nombre: "Retiro+limpieza+contenciones", categoria: CategoriaArancel.ORTODONCIA },
  { nombre: "Retiro+limpieza (sin contenciones)", categoria: CategoriaArancel.ORTODONCIA },
  // GENERAL
  { nombre: "DOE estampado", categoria: CategoriaArancel.GENERAL },
  { nombre: "DOE termopolimerizable", categoria: CategoriaArancel.GENERAL },
  { nombre: "Contención removible", categoria: CategoriaArancel.GENERAL },
  { nombre: "Contención fija inferior", categoria: CategoriaArancel.GENERAL },
  { nombre: "Blanqueamiento unimaxilar", categoria: CategoriaArancel.GENERAL },
  { nombre: "Blanqueamiento bimaxilar", categoria: CategoriaArancel.GENERAL },
  { nombre: "Re-blanqueamiento (limpieza y 1 jeringa)", categoria: CategoriaArancel.GENERAL },
  { nombre: "Blanqueamiento intracoronario", categoria: CategoriaArancel.GENERAL },
  { nombre: "Urgencias nocturnas/feriados", categoria: CategoriaArancel.GENERAL },
  { nombre: "Urgencias con tratamiento sistémico", categoria: CategoriaArancel.GENERAL },
  { nombre: "Certificado médico", categoria: CategoriaArancel.GENERAL },
  { nombre: "Consulta", categoria: CategoriaArancel.GENERAL },
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { profesionalId } = body;

    if (!profesionalId) {
      return NextResponse.json({ error: "profesionalId es requerido" }, { status: 400 });
    }

    const id = parseInt(profesionalId);
    if (isNaN(id)) {
      return NextResponse.json({ error: "profesionalId inválido" }, { status: 400 });
    }

    // Verificar que el profesional exista
    const profesional = await prisma.profesional.findUnique({ where: { id } });
    if (!profesional) {
      return NextResponse.json({ error: "Profesional no encontrado" }, { status: 404 });
    }

    // Eliminar aranceles existentes del profesional para reemplazar con la plantilla
    // 1. Borrar historial de precios de los aranceles de este profesional
    const arancelesExistentes = await prisma.arancel.findMany({
      where: { profesionalId: id },
      select: { id: true },
    });
    const ids = arancelesExistentes.map((a) => a.id);

    if (ids.length > 0) {
      await prisma.arancelHistorial.deleteMany({ where: { arancelId: { in: ids } } });
      // 2. Desconectar ítems de presupuesto que referencian estos aranceles
      await prisma.presupuestoItem.updateMany({
        where: { arancelId: { in: ids } },
        data: { arancelId: null },
      });
      // 3. Eliminar los aranceles
      await prisma.arancel.deleteMany({ where: { profesionalId: id } });
    }

    await prisma.arancel.createMany({
      data: PLANTILLA.map((item) => ({
        ...item,
        precio: 0,
        profesionalId: id,
      })),
    });

    return NextResponse.json({ ok: true, total: PLANTILLA.length });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
