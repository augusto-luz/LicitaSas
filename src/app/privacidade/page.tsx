export default function PrivacidadePage() {
  return (
    <main style={{ maxWidth: 700, margin: "0 auto", padding: 24 }}>
      <h1>Política de Privacidade</h1>
      <p style={{ color: "var(--muted)", fontSize: 14 }}>
        <strong>Aviso:</strong> este texto é um modelo de placeholder gerado automaticamente e{" "}
        <strong>não constitui aconselhamento jurídico</strong>. Substitua pelo texto revisado por
        um advogado (especialista em LGPD) antes de lançar a aplicação em produção.
      </p>

      <h2>1. Dados coletados</h2>
      <ul>
        <li>Dados de cadastro: nome, e-mail, CNPJ, telefone, CNAEs de interesse, região de atuação</li>
        <li>Dados de uso: editais salvos, análises geradas, certidões cadastradas</li>
        <li>Dados de pagamento: processados diretamente pelo Stripe (não armazenamos números de cartão)</li>
      </ul>

      <h2>2. Como os dados são protegidos</h2>
      <p>
        CNPJ e telefone são armazenados de forma cifrada (AES-256) no banco de dados. Toda
        comunicação com a plataforma é feita via TLS.
      </p>

      <h2>3. Finalidade do tratamento</h2>
      <p>
        Os dados são usados exclusivamente para personalizar a curadoria de editais, gerar
        análises com IA e enviar as notificações que você configurar (e-mail e/ou WhatsApp).
      </p>

      <h2>4. Compartilhamento com terceiros</h2>
      <p>
        Utilizamos provedores de infraestrutura (Vercel, Neon), processamento de IA (OpenAI),
        pagamentos (Stripe) e envio de comunicações (Resend, Meta WhatsApp Business API) apenas na
        medida necessária para operar o serviço.
      </p>

      <h2>5. Seus direitos (LGPD)</h2>
      <p>
        Você pode solicitar a exclusão da sua conta e dos seus dados pessoais a qualquer momento
        na sua página de perfil. Contas inativas por 12 meses são anonimizadas automaticamente.
      </p>

      <h2>6. Retenção</h2>
      <p>
        Logs de auditoria e acesso são mantidos por 90 dias e depois removidos automaticamente.
      </p>

      <h2>7. Contato</h2>
      <p>Dúvidas sobre esta política podem ser enviadas para o e-mail de suporte da plataforma.</p>
    </main>
  );
}
