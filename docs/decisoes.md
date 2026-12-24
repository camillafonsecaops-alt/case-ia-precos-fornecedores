# Decisões de projeto

## 1. IA apenas na leitura
**Contexto:** cada fornecedor usa um layout e há páginas em imagem.
**Decisão:** o modelo extrai; regras em código conferem; uma pessoa aprova.
**Descartado:** parser por regras para cada fornecedor (manutenção alta) e publicação direta da saída da IA (sem controle).
**Custo:** depende de um serviço externo e de cota.

## 2. Saída estruturada
**Decisão:** JSON Schema e temperatura 0. Saída incompleta interrompe o fluxo com erro, em vez de gravar dado parcial.

## 3. Conferência independente do modelo
**Decisão:** o preço é procurado no texto extraído do PDF. Sem texto (página escaneada), a linha vai para revisão.
**Limite:** confirma que o número existe no documento, não que está na linha certa. Ordem das grades e duplicidade cobrem parte desse risco.

## 4. Errata por regra
**Decisão:** o modelo aponta a correção e o código aplica, mantendo o valor impresso. Se houver mais de uma linha candidata, não aplica e sinaliza.

## 5. Aprovação por exceção
**Decisão:** itens sem alerta em lote, itens com alerta um a um pelo código. Mudança de preço volta a ficar pendente.

## 6. O que falta para produção
Login e alçada de aprovador, log de auditoria imutável, tratamento de erro com nova tentativa e aviso, conjunto de teste com vários fornecedores e acompanhamento da taxa de correção humana.
