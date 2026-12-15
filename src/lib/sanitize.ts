// Sanitização de texto puro (sem jsdom, que quebra o build na Vercel):
// remove tags HTML e caracteres de controle.
export function sanitizeText(input: string): string {
  return input.replace(/<[^>]*>/g, "").replace(/[\u0000-\u001F\u007F]/g, "");
}
