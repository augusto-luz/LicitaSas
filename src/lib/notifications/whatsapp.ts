/**
 * Integração com a Meta Cloud API (WhatsApp Business).
 * Requer um número verificado e um template de mensagem pré-aprovado pela Meta
 * (mensagens fora da janela de 24h só podem ser enviadas via template).
 *
 * Configure um template chamado "editais_diarios" no WhatsApp Manager antes
 * de usar esta função em produção — o exemplo abaixo assume um template com
 * uma variável de corpo (contagem de editais).
 */

const WHATSAPP_API_VERSION = "v20.0";

export async function sendWhatsAppEditaisDiarios(telefone: string, quantidadeEditais: number) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    throw new Error("WHATSAPP_TOKEN ou WHATSAPP_PHONE_NUMBER_ID não configurados");
  }

  // Número em formato E.164 sem "+" (padrão exigido pela API), ex: 5511999999999
  const to = telefone.replace(/\D/g, "");

  const res = await fetch(
    `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: "editais_diarios",
          language: { code: "pt_BR" },
          components: [
            {
              type: "body",
              parameters: [{ type: "text", text: String(quantidadeEditais) }],
            },
          ],
        },
      }),
    }
  );

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(`Falha ao enviar WhatsApp (${res.status}): ${errorBody}`);
  }

  return res.json();
}
