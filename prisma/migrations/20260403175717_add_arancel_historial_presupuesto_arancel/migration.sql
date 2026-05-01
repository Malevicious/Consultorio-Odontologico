-- CreateTable
CREATE TABLE "ArancelHistorial" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "precioAnterior" REAL NOT NULL,
    "precioNuevo" REAL NOT NULL,
    "cambiadoEn" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "arancelId" INTEGER NOT NULL,
    CONSTRAINT "ArancelHistorial_arancelId_fkey" FOREIGN KEY ("arancelId") REFERENCES "Arancel" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PresupuestoItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cantidad" INTEGER NOT NULL DEFAULT 1,
    "precioUnitario" REAL NOT NULL,
    "pieza" TEXT,
    "estado" TEXT NOT NULL DEFAULT 'pendiente',
    "presupuestoId" INTEGER NOT NULL,
    "tratamientoId" INTEGER,
    "arancelId" INTEGER,
    CONSTRAINT "PresupuestoItem_presupuestoId_fkey" FOREIGN KEY ("presupuestoId") REFERENCES "Presupuesto" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PresupuestoItem_tratamientoId_fkey" FOREIGN KEY ("tratamientoId") REFERENCES "Tratamiento" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "PresupuestoItem_arancelId_fkey" FOREIGN KEY ("arancelId") REFERENCES "Arancel" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_PresupuestoItem" ("cantidad", "estado", "id", "pieza", "precioUnitario", "presupuestoId", "tratamientoId") SELECT "cantidad", "estado", "id", "pieza", "precioUnitario", "presupuestoId", "tratamientoId" FROM "PresupuestoItem";
DROP TABLE "PresupuestoItem";
ALTER TABLE "new_PresupuestoItem" RENAME TO "PresupuestoItem";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
