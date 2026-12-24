# Do PDF do fornecedor ao preço aprovado

Protótipo de automação com IA e aprovação humana, construído para um case técnico de processo seletivo (Analista de IA e Automação de Processos). Nomes, marcas, links e dados da empresa foram removidos.

## Problema
Fornecedores enviam tabelas de preço em PDF, cada um no seu formato. Alguém copia linha a linha e confere no olho. É lento, sujeito a erro e sem registro de quem aprovou.

## Arquitetura
```mermaid
flowchart LR
  A[Formulário: PDF] --> B[Preparar pedido]
  B --> C[Extrair texto do PDF]
  C --> D[Gemini: extração estruturada]
  D --> E[Regras em JavaScript]
  E --> F[Planilha .xlsx]
  E --> G[(Data Table: catálogo)]
  H[Formulário: aprovação] --> I[Aplicar decisão]
  I --> G
  I --> J[Só o aprovado é publicado]
```

## A lógica: a IA lê, o código testa, a pessoa decide

| Camada | Responsabilidade | Por que ali |
|---|---|---|
| IA | Ler o PDF, inclusive página escaneada, e devolver itens, correções e condições | Layout varia; regra fixa não dá conta |
| Código | Aplicar errata, conferir se o preço existe no texto, checar ordem das grades e duplicidade | Verificação precisa ser repetível e explicável |
| Pessoa | Aprovar em lote o que não tem alerta e um a um o que tem | Preço publicado tem consequência comercial |

## Decisões técnicas
- **Saída com JSON Schema e temperatura 0**: o modelo responde em formato fixo, não em texto livre.
- **Duas fontes**: o PDF vai para o modelo e o texto extraído serve para conferir o número.
- **Errata aplicada por código**, não pelo modelo, guardando o valor impresso.
- **Instrução contra injeção**: texto dentro do PDF é tratado como dado, não como comando.
- **Chave composta e upsert**: reenvio atualiza, não duplica; variação acima de 20% volta para revisão.
- **Aprovação invalidada se o preço mudar**.
- **Planilha .xlsx gerada sem biblioteca externa** (OOXML e ZIP montados no nó Code).
- **Credencial no cofre do n8n**, nunca no código.

## Opções de automação avaliadas para evoluir
| Etapa | Hoje no protótipo | Próxima opção |
|---|---|---|
| Entrada | Upload no formulário | IA identifica o PDF no e-mail e envia ao fluxo |
| Aprovação | Formulário | Pedido por e-mail ou chat corporativo, com login |
| Consulta | Planilha e tabela do n8n | Catálogo lendo a base em tempo real |
| Destino | Publicação no fluxo | Integração com ERP e orçamento |

## Resultado no arquivo de teste
105 de 105 preços iguais ao gabarito e 8 linhas enviadas para revisão. Vale para aquele arquivo, não é taxa de acerto geral. O gabarito foi montado com apoio de IA e conferido nas páginas. O PDF de teste não está no repositório.

## Ferramentas
n8n Cloud, Gemini 3.8 Flash, JavaScript e HTML. Claude (Anthropic) como apoio no desenho, no código e nos testes.

## Estrutura
```
n8n/    fluxo completo para importar
src/    código de cada nó, igual ao que está no fluxo
tests/  testes das regras com dados fictícios
docs/   decisões de projeto e o que falta para produção
```

## Testes das regras (sem n8n e sem chave)
```bash
node --test tests/regras.test.js
```
Requer Node 18 ou superior. Cobre conferência de preço, errata, ordem das grades, duplicidade, geração da planilha, aprovação e publicação.

## Como testar o fluxo
1. Importe `n8n/fluxo_tabela_precos.json` (n8n com Data Table).
2. No nó "Extrair com Gemini", crie a credencial Header Auth: nome `x-goog-api-key`, valor igual à sua chave.
3. Execute a partir de "Enviar tabela" com um PDF de tabela de preços fictício.
4. Execute a partir de "Aprovar preços" para publicar.

## Limites
Sem login de aprovador, testado com um fornecedor, sem medição em operação real.
