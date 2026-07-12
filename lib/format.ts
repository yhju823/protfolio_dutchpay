export function formatKRW(value: number): string {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

export function parseNumber(value: string): number {
  const normalized = value.replace(/[^\d]/g, "");
  return normalized ? Number(normalized) : 0;
}

export function formatNumberInput(value: number): string {
  if (!value) return "";
  return Math.round(value).toLocaleString("ko-KR");
}
