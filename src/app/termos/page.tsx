export default function TermosPage() {
  return (
    <main style={{ maxWidth: 700, margin: "0 auto", padding: 24 }}>
      <h1>Termos de Uso</h1>
      <p style={{ color: "var(--muted)", fontSize: 14 }}>
        <strong>Aviso:</strong> este texto é um modelo de placeholder gerado automaticamente e{" "}
        <strong>não constitui aconselhamento jurídico</strong>. Substitua pelo texto revisado por
        um advogado antes de lançar a aplicação em produção.
      </p>

      <h2>1. Objeto</h2>
      <p>
        O Licita SaaS é uma plataforma de curadoria e análise de editais de licitações públicas
        brasileiras, oferecida nas modalidades Lite, Pro e Premium.
      </p>

      <h2>2. Cadastro e responsabilidades do usuário</h2>
      <p>
        O usuário é responsável pela veracidade dos dados cadastrados e por manter suas
        credenciais de acesso em sigilo.
      </p>

      <h2>3. Natureza das análises de IA</h2>
      <p>
        As análises geradas por inteligência artificial (Fase 2) são estimativas baseadas no texto
        do edital fornecido e podem conter imprecisões. Elas não substituem a leitura integral do
        edital nem assessoria jurídica/contábil especializada.
      </p>

      <h2>4. Pagamentos e cancelamento</h2>
      <p>
        As assinaturas são cobradas mensalmente via Stripe e podem ser canceladas a qualquer
        momento, com efeito ao final do ciclo vigente.
      </p>

      <h2>5. Limitação de responsabilidade</h2>
      <p>
        O Licita SaaS não garante a disponibilidade contínua dos portais de origem dos editais
        (ComprasNet, PNCP, Diários Oficiais) nem a completude dos dados neles publicados.
      </p>

      <h2>6. Alterações</h2>
      <p>Estes termos podem ser atualizados periodicamente, com aviso prévio aos usuários.</p>
    </main>
  );
}
