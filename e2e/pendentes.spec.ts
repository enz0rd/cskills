import { test } from "@playwright/test";

// Cases for screens that do not exist yet (UI/UX + Frontend). test.fixme = pending:
// Playwright lists them and does not run them. Turn each into a real test when the screen lands.
// IDs match qa/plano.md.
const pendente = (id: string, titulo: string) => test.fixme(`${id} ${titulo}`, async () => {});

test.describe("Pendente: interface ainda não construída", () => {
  pendente("F1-01", "F1.1 cartão mostra nome, descrição em 2 linhas, categoria e marketplace");
  pendente("F1-04", "F1.4 lotes de 60 com Mostrar mais; total continua correto");
  pendente("F2-01", "F2.1 busca filtra em até 100 ms sem ir ao servidor");
  pendente("F2-02", "F2.2 busca considera nome, descrição, autor, categoria, skills; nome pesa mais");
  pendente("F2-03", "F2.3 tolera 1 erro de digitação (figam acha figma)");
  pendente("F2-04", "F2.4 prefixo (rev acha review)");
  pendente("F2-05", "F2.5 sem resultado: mensagem e botão Limpar busca");
  pendente("F2-06", "F2.6 termo na URL ?q= reproduz o resultado");
  pendente("F3-01", "F3.1 categorias vêm do índice com contagem");
  pendente("F3-02", "F3.2 categoria filtra e combina com a busca");
  pendente("F3-04", "F3.4 categoria na URL ?categoria=; Todas remove o filtro");
  pendente("F4-01", "F4.1 /plugin/<marketplace>/<nome> abre o detalhe; 404 tem link para a lista");
  pendente("F4-02", "F4.2 detalhe mostra todos os campos e a data da leitura");
  pendente("F4-03", "F4.3 detalhe mostra os 2 comandos com botão Copiar");
  pendente("F4-04", "F4.4 Copiar põe o texto exato e mostra Copiado por 2 s; Enter e Espaço");
  pendente("F4-05", "F4.5 não há botão Instalar");
  pendente("F5-01", "F5.1 Ver origem e Site no detalhe");
  pendente("F6-02", "F6.2 rodapé com Dados atualizados em <data e hora>");
  pendente("TEC-01", "teclado: / foca a busca, Esc limpa");
  pendente("TEC-02", "teclado: ordem de Tab lógica em lista, filtros, detalhe, voltar");
  pendente("TEC-03", "aria-live anuncia contagem de resultados e Copiado");
  pendente("TEL-01", "tela pequena: categorias em menu, comandos longos não estouram, alvos de 44 x 44 px");
  pendente("EST-01", "estado carregando o índice");
  pendente("EST-02", "estado erro ao carregar o índice");
  pendente("SOB-01", "Sobre: fontes com data e estado, aviso de site não oficial");
  pendente("SOB-02", "Sobre: fonte desatualizada aparece marcada");
  pendente("NAV-01", "voltar do detalhe preserva busca e filtro");
});
