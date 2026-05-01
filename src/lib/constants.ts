export const CATEGORIAS_ARANCEL = [
  { value: "ODONTOPEDIATRIA", label: "Odontopediatría" },
  { value: "OPERATORIA", label: "Operatoria" },
  { value: "PERIODONCIA", label: "Periodoncia" },
  { value: "CIRUGIA", label: "Cirugías" },
  { value: "ENDODONCIA", label: "Endodoncia" },
  { value: "PROTESIS", label: "Prótesis" },
  { value: "ORTODONCIA", label: "Ortodoncia" },
  { value: "GENERAL", label: "General" },
] as const;

export type CategoriaArancel =
  | "ODONTOPEDIATRIA"
  | "OPERATORIA"
  | "PERIODONCIA"
  | "CIRUGIA"
  | "ENDODONCIA"
  | "PROTESIS"
  | "ORTODONCIA"
  | "GENERAL";

export const LABEL_CATEGORIA: Record<string, string> = {
  ODONTOPEDIATRIA: "Odontopediatría",
  OPERATORIA: "Operatoria",
  PERIODONCIA: "Periodoncia",
  CIRUGIA: "Cirugías",
  ENDODONCIA: "Endodoncia",
  PROTESIS: "Prótesis",
  ORTODONCIA: "Ortodoncia",
  GENERAL: "General",
};
