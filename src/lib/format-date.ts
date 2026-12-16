export const months = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** «2026-09-15» → «15 de septiembre de 2026». */
export function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return `${day} de ${months[month - 1]} de ${year}`;
}
