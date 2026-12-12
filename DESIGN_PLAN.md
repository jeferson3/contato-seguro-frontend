# Plano de design — Pessoa e Envolvimento

## Objetivo

Dar ao membro de comitê um cadastro central de pessoas para reutilizar em vários relatos e um lugar para consultar quem está envolvido em cada caso. Ao abrir um relato, o membro deve conseguir identificar seu anonimato sem precisar deduzir a informação pela lista de envolvidos.

A implementação será feita em `client/`, usando os contratos da API existente. O escopo inclui cadastro e consulta de pessoas, inclusão e consulta de vínculos e indicação de anonimato. A entrega também incluirá a edição e a exclusão de pessoas e a remoção de vínculos dos relatos. [Mini PRD](MINI_PRD.md) · [Contratos da API](API.md) · [Processo da entrega](README.md#processo-da-entrega)

## Encaixe nas telas atuais

| Tela | Situação atual | Proposta |
| --- | --- | --- |
| Dashboard | Página inicial com aviso sobre os dados de exemplo | Mantém a função de boas-vindas. |
| Empresas | Tabela com botão de cadastro e formulários em modal | Permanece como está. Vai servir de referência para a página "Pessoas". |
| Relatos | Tabela com título, status de investigação e ações por linha | Acrescenta botão de ação **Envolvidos** com ícone, que abre um modal central com as pessoas envolvidas e ação de remover e adicionar pessoa ao relato. |
| Pessoas | O menu lateral, a rota e a página não existem | Novo menu lateral chamado "Pessoas", com rota `/peoples`. Essa tela vai listar pessoas conforme [Contrato da API](API.md) com ações de cadastro(modal), edição(modal) e remoção(com confirmação de exclusão). Todos os erros de validação deve ser mostrados para o usuário.|

A ação por linha mantém o vínculo no contexto do relato e permite consultar envolvidos sem abrir o formulário de edição. O modal de envolvidos apresenta **Anônimo** ou **Identificado** junto ao título do relato. O status de investigação continua na tabela de Relatos. [Menu](client/src/MainLayout.tsx) · [Empresas](client/src/pages/Companies.page.tsx) · [Relatos](client/src/pages/Records.page.tsx) · [Dashboard](client/src/pages/Dashboard.page.tsx)

## Pessoa

- Listar os registros com `GET /people` e oferecer o cadastro em modal, seguindo o padrão de Empresas com tabela e formulário do Ant Design.
- Exigir nome completo, CPF, e-mail e data de nascimento. Validar o formato do e-mail e enviar `cpf` como texto com exatamente 11 dígitos, preservando zeros à esquerda. Usar `YYYY-MM-DD` para `birth_date`, sem conversão de fuso horário.
- Enviar `name`, `cpf`, `email` e `birth_date` no `POST /people`. A pessoa pertence ao cadastro global, portanto o formulário dispensa seleção de empresa.
- Na edição, abrir o modal com os quatro campos preenchidos a partir da pessoa selecionada. Enviar os mesmos campos ao `PUT /people/{id}`. Aplicar as mesmas validações do cadastro. Manter o próprio CPF é permitido, mas usar o CPF de outra pessoa gera conflito.
- Na exclusão, pedir confirmação antes de enviar `DELETE /people/{id}`. Após sucesso, fechar a confirmação e recarregar a lista. Em caso de erro, manter a pessoa na lista e mostrar um alerta.
- Após cadastrar ou editar com sucesso, fechar o modal e recarregar a lista. Em caso de falha no envio, exibir um alerta e preservar os valores preenchidos.

## Envolvimento

Ao abrir o modal de envolvidos, consultar `GET /records/{record_id}/involvements`. Mostrar nome e papel de cada pessoa e usar o `is_anonymous` retornado pela API para definir o selo. Pela regra do produto, um relato sem Relatante é anônimo, inclusive quando já tem outros envolvidos. O selo aparece após a consulta bem-sucedida.

Na ação **Adicionar**, oferecer um seletor pesquisável(desabilitar pessoas já vinculadas naquele relato) por nome, com CPF para distinguir homônimos, e um seletor obrigatório de papel. Enviar `person_id` e `type` para `POST /records/{record_id}/involvements`.

Na ação **Remover**, pedir confirmação antes de enviar `DELETE /records/{record_id}/involvements/{involvement_id}`, usando o ID do vínculo. Após adicionar ou remover com sucesso, refazer a consulta de envolvidos para atualizar a lista e o selo a partir da mesma resposta. Em caso de falha no envio, mostrar um alerta e manter a lista exibida.

Se a API retornar um vínculo com `person: null` após a exclusão de uma pessoa, exibir **Pessoa excluída**, manter o papel e permitir remover o vínculo. O selo segue o `is_anonymous` informado pela API. Um vínculo de Relatante ainda pode manter o relato como **Identificado** até ser removido.

### Tipos de envolvimento:
| Rótulo | Valor enviado |
| --- | --- |
| Relatante | `whistleblower` |
| Testemunha | `witness` |
| Vítima | `victim` |
| Denunciado | `denounced` |

## Integração

| Ponto de integração | Decisão |
| --- | --- |
| Cliente HTTP | Reutilizar o cliente `Request` e a tipagem `Service`. Os exemplos da API descrevem os dados dentro de `data`. |
| Listagem de pessoas | Ler `data.people` na resposta de `GET /people`. |
| Consulta de envolvidos | Ler `data.involvements` e `data.is_anonymous` na resposta de `GET /records/{record_id}/involvements`. |

[Cliente HTTP](client/src/domain/@shared/request.ts) · [Tipos de resposta](client/src/domain/@shared/service.type.ts) · [Controlador de pessoas](server/src/Controllers/PersonController.php) · [Controlador de envolvimento](server/src/Controllers/InvolvementController.php)

## Riscos

| Risco | Decisão |
| --- | --- |
| Mostrar anonimato incorreto ou dados de outro relato | Consultar os envolvidos ao abrir o modal de envolvidos, associar a resposta ao relato selecionado e ocultar o selo enquanto a consulta estiver pendente ou tiver falhado. A consulta por relato evita carregar envolvidos de cada linha da tabela. |
| Confundir uma falha de rede com lista vazia | Distinguir carregamento, vazio e erro nas consultas. Oferecer nova tentativa quando a leitura falhar e preservar os dados preenchidos quando o envio falhar. Implementar um componente *skeleton loader* para mostrar o carregamento da requisição.|
| Criar duplicatas por cliques repetidos ou dados desatualizados | Bloquear o envio enquanto a requisição estiver em andamento e tratar os conflitos devolvidos pela API. Se a gravação for confirmada e a recarga falhar, oferecer nova tentativa de consulta. |
| Interpretar incorretamente um erro quando o status HTTP diverge do campo `statusCode` da resposta. [Evidência](doc/evidencias/risco-http.png) | Usar o campo `statusCode` do corpo para tratar os erros estruturados e exibir `error.description` no alerta quando disponível. Em caso de falha de rede, resposta ilegível ou mensagem ausente, mostrar uma mensagem genérica adequada à ação. |
| Ao remover um vínculo, a API faz uma exclusão lógica (*soft delete*). O vínculo deixa de aparecer na consulta, mas o índice único de `record_id` e `person_id` continua valendo. Tentar vincular a mesma pessoa ao mesmo relato novamente resulta em erro `500` da API. | Exibir um alerta quando a tentativa falhar e manter a lista e o selo conforme os dados confirmados pela API. O novo vínculo depende de uma correção no back-end. |

## Validação manual prevista

| Cenário | Resultado esperado |
| --- | --- |
| Cadastrar uma pessoa com os quatro campos válidos | A pessoa aparece em Pessoas e fica disponível para seleção em Relatos. |
| Enviar um CPF já cadastrado | Ao receber o conflito, manter os dados do formulário, indicar o erro com um alerta e impedir o cadastro duplicado. |
| Editar uma pessoa mantendo o próprio CPF | Os dados atualizados aparecem na listagem após salvar. |
| Editar uma pessoa usando o CPF de outra | A API retorna conflito, o alerta explica o erro e os valores digitados permanecem no modal. |
| Confirmar a exclusão de uma pessoa vinculada | A pessoa sai da listagem de Pessoas e deixa de aparecer como opção para novos vínculos. No relato existente, a linha mostra **Pessoa excluída**, mantém o papel e permite remover o vínculo. Se ela era a única Relatante, o selo continua **Identificado** enquanto o vínculo existir. |
| Enviar um formulário com campo obrigatório vazio | A interface mantém o botão de *submit* desabilitado e impede o envio. Caso o usuário clique em cima do campo e não insira valores, ao sair do foco do campo ele deve ficar com bordar vermelhas.|
| Abrir um relato sem relatante e vincular uma testemunha | A testemunha aparece na lista e o selo continua **Anônimo**. |
| Vincular outra pessoa como relatante | O vínculo aparece e o selo muda para **Identificado**. O resultado persiste ao reabrir o modal de envolvidos. |
| Tentar selecionar a mesma pessoa novamente para o mesmo relato | A pessoa fica indisponível na seleção, mesmo para outro papel. |
| Abrir o mesmo relato em duas abas e tentar salvar o mesmo vínculo nas duas | Após salvar na primeira aba, o envio pela segunda, ainda desatualizada, recebe `409`. Um alerta informa o conflito e apenas um vínculo é criado. |
| Remover o último vínculo de Relatante | Após confirmar, o vínculo desaparece e o selo muda para **Anônimo**, mesmo que existam outros envolvidos. |
| Remover um vínculo e tentar adicionar a mesma pessoa ao mesmo relato | Após a remoção, o vínculo desaparece da lista. A tentativa de adicioná-lo novamente retorna erro `500` da API. Registrar o código na evidência do teste e verificar se a interface exibe um alerta e mantém a lista e o selo confirmados pela API. |
| Simular uma falha de rede ao salvar uma pessoa | A interface mostra uma mensagem alternativa no alerta e preserva os valores preenchidos. |
| Vincular a mesma pessoa a outro relato com outro papel | O vínculo é aceito e aparece no relato correto. |

Na execução, será registrado em Markdown os cenários, os passos realizados, o resultado esperado e o obtido junto com evidências.
