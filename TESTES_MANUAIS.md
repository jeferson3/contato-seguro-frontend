# Testes manuais — Pessoa e Envolvimento

Roteiro baseado na [validação manual do plano de design](DESIGN_PLAN.md#validação-manual-prevista). Use dados fictícios e preencha os resultados e as evidências após cada execução.

- **Data da execução** — 12/12/2026
- **Ambiente** — Desenvolvimento

## Pessoa

### 01. Cadastrar uma pessoa

**Passos**

1. Abra **Pessoas → Cadastrar**.
2. Preencha nome, CPF de 11 dígitos ainda livre, e-mail e data de nascimento.
3. Salve.
4. Confira a listagem e procure a pessoa no seletor **Envolvidos → Adicionar** de um relato.

**Resultado esperado** — O toaster confirma o cadastro. A pessoa aparece na listagem e pode ser selecionada para um vínculo.

**Resultado obtido** — A pessoa foi cadastrada. O toaster exibiu a mensagem de sucesso, e a pessoa apareceu na listagem de Pessoas e no seletor de envolvidos do relato.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 01 | Vídeo  | [Vídeo](doc/tests/evidencia_01.webm) | Vídeo salvando a pessoa|
| Evidência 02 | Imagem | [Imagem](doc/tests/evidencia_01.png) | Imagem da pessoa no seletor de envolvidos do relato 1|

### 02. Cadastrar com CPF duplicado

**Passos**

1. Abra um novo cadastro, use o CPF de uma pessoa já cadastrada e preencha os demais campos com valores válidos.
2. Salve e confira o formulário e a listagem.

**Resultado esperado** — Uma notificação de erro no toaster informa o conflito, os campos permanecem preenchidos e a listagem contém apenas o cadastro original para esse CPF.

**Resultado obtido** — O toaster exibiu a mensagem “CPF already registered” ao tentar cadastrar a pessoa.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 01 | Vídeo  | [Vídeo](doc/tests/evidencia_02.webm) | Vídeo da tentativa de cadastro com notificação de erro|


### 03. Editar mantendo o próprio CPF

**Passos**

1. Abra a edição de uma pessoa, confira os valores preenchidos, altere o e-mail e salve sem mudar o CPF.
2. Confira a listagem.

**Resultado esperado** — O toaster confirma a atualização. A listagem mostra o novo e-mail e o CPF original.

**Resultado obtido** — Apenas o e-mail da pessoa foi alterado. O toaster exibiu a mensagem de sucesso, e a listagem mostrou o valor atualizado.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 03 | Vídeo  | [Vídeo](doc/tests/evidencia_03.webm) | Vídeo da edição da pessoa com notificação de sucesso|


### 04. Editar usando o CPF de outra pessoa

**Passos**

1. Cadastre ou identifique duas pessoas.
2. Abra a edição da primeira, substitua o CPF pelo da segunda e salve.

**Resultado esperado** — A API retorna conflito. O toaster informa o erro, os valores digitados permanecem no modal e o CPF original continua na listagem.

**Resultado obtido** — Não foi possível atualizar a pessoa. O toaster informou que o CPF já estava em uso.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 04 | Vídeo  | [Vídeo](doc/tests/evidencia_04.webm) | Vídeo da tentativa de edição com notificação de CPF já em uso|

### 05. Excluir uma pessoa vinculada

**Passos**

1. Escolha uma pessoa que seja a única **Relatante** de um relato.
2. Em **Pessoas**, exclua essa pessoa e confirme.
3. Confira a listagem, reabra **Envolvidos** no relato e consulte o seletor **Adicionar**.

**Resultado esperado** — O toaster confirma a exclusão. A pessoa sai da listagem e do seletor. O vínculo existente mostra **Pessoa excluída**, mantém o papel e oferece a ação **Remover**. O selo continua **Identificado** enquanto esse vínculo existir.

**Resultado obtido** — A pessoa foi excluída. O toaster exibiu a mensagem de sucesso, e a pessoa passou a aparecer como “Pessoa excluída” na lista de envolvidos do relato.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 05 | Vídeo  | [Vídeo](doc/tests/evidencia_05.webm) | Vídeo removendo a pessoa com alerta de sucesso e aparecendo "Pessoa excluída" na listagem de envolvidos do relato |

### 06. Deixar um campo obrigatório vazio

**Passos**

1. Abra **Pessoas → Cadastrar**.
2. Preencha os demais campos, coloque o foco em **Nome completo** e saia do campo sem preencher.
3. Confira o campo e o botão **Cadastrar**.

**Resultado esperado** — O campo recebe borda vermelha e mensagem de validação. O botão fica desabilitado e o formulário não é enviado.

**Resultado obtido** — O botão **Cadastrar** permaneceu desabilitado, e o campo **Nome completo** ficou com a borda vermelha após perder o foco.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 06 | Vídeo  | [Vídeo](doc/tests/evidencia_06.webm) | Vídeo tentando cadastrar pessoa com erros de validação no formulário|

### 07. Simular falha de rede ao salvar

**Passos**

1. Abra o cadastro e preencha os quatro campos com dados válidos.
2. Nas ferramentas do navegador, deixe a rede offline e clique em **Cadastrar**.
3. Observe o modal e restaure a rede ao terminar.

**Resultado esperado** — Uma notificação de erro no toaster apresenta uma mensagem alternativa. O modal permanece aberto com os valores preenchidos.

**Resultado obtido** — Ao tentar cadastrar a pessoa com a rede offline, o toaster exibiu a mensagem “Não foi possível salvar a pessoa. Tente novamente.”

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 07 | Vídeo  | [Vídeo](doc/tests/evidencia_07.webm) | Vídeo tentando cadastrar pessoa com internet desligada mostrando erro "Não foi possível salvar a pessoa. Tente novamente." |

## Envolvimento

### 08. Adicionar testemunha a relato anônimo

**Passos**

1. Abra **Relatos → Envolvidos** em um relato sem Relatante e confira o selo.
2. Clique em **Adicionar**, escolha uma pessoa ainda sem vínculo nesse relato, selecione **Testemunha** e salve.

**Resultado esperado** — O toaster confirma a inclusão. A testemunha aparece na lista e o selo continua **Anônimo**.

**Resultado obtido** — Ao adicionar o vínculo, o toaster exibiu a mensagem de sucesso. A pessoa apareceu na lista, e o selo continuou como “Anônimo”.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 08 | Vídeo  | [Vídeo](doc/tests/evidencia_08.webm) | Vídeo cadastrando pessoa em envolvimento de relato e mostrando mensagem de sucesso sem mudar selo "Anônimo" |

### 09. Adicionar relatante

**Passos**

1. No relato anônimo com a testemunha, vincule outra pessoa como **Relatante**.
2. Feche e reabra o modal **Envolvidos**.

**Resultado esperado** — O vínculo aparece e o selo muda para **Identificado**. Ambos aparecem ao reabrir o modal.

**Resultado obtido** — Ao adicionar o vínculo, o toaster exibiu a mensagem de sucesso. A pessoa apareceu na lista, e o selo mudou para “Identificado”.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 09 | Vídeo  | [Vídeo](doc/tests/evidencia_09.webm) | Vídeo cadastrando pessoa em envolvimento de relato e mostrando mensagem de sucesso mudando o selo para "Identificado" |

### 10. Impedir novo vínculo para pessoa já envolvida

**Passos**

1. Em um relato com um vínculo ativo, clique em **Adicionar**.
2. Pesquise a pessoa já vinculada e tente selecioná-la com outro papel.

**Resultado esperado** — A pessoa fica indisponível para seleção, mesmo com outro papel.

**Resultado obtido** — A opção da pessoa já vinculada estava desabilitada no seletor.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 10 | Vídeo  | [Vídeo](doc/tests/evidencia_10.webm) | Vídeo tentando selecionar a pessoa para cadastrar no envolvimento, sem sucesso porque a opção da pessoa está desabilitada |

### 11. Receber conflito ao salvar o mesmo vínculo em duas abas

**Passos**

1. Abra o mesmo relato em duas abas antes de criar o vínculo.
2. Em ambas, abra **Adicionar** e selecione a mesma pessoa ainda sem vínculo e um tipo de envolvimento.
3. Clique em **Salvar vínculo** na primeira aba e aguarde a confirmação de sucesso.
4. Sem recarregar a segunda, tente salvar nela.
5. Na aba **Rede**, confira o status HTTP e o campo `statusCode` do JSON. Consulte a lista atualizada.

**Resultado esperado** — O segundo envio retorna `409`. O toaster exibe uma notificação de erro e apenas um vínculo é criado.

**Resultado obtido** — Na primeira aba, o vínculo foi criado, o toaster exibiu a mensagem de sucesso e a pessoa apareceu na lista. Na segunda aba, o toaster exibiu a mensagem “Person already involved in this record”.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 11 | Vídeo  | [Vídeo](doc/tests/evidencia_11.webm) | Vídeo tentando cadastrar a mesma pessoa no mesmo relato em duas abas, com sucesso na primeira e erro na segunda |

### 12. Remover o último relatante

**Passos**

1. Abra um relato com uma única pessoa no papel **Relatante** e pelo menos outro envolvido.
2. Na linha do Relatante, clique em **Remover** e confirme.

**Resultado esperado** — O toaster confirma a remoção. O vínculo do Relatante desaparece, os outros permanecem e o selo muda para **Anônimo**.

**Resultado obtido** — Ao remover o relatante, o toaster exibiu a mensagem de sucesso. O outro envolvido permaneceu na lista, e o selo mudou para “Anônimo”.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 12 | Vídeo  | [Vídeo](doc/tests/evidencia_12.webm) | Vídeo removendo "Relatante" com alerta de sucesso e mudança do selo para "Anônimo" |

### 13. Tentar adicionar novamente um vínculo removido

**Passos**

1. Em **Envolvidos**, escolha um vínculo ativo de uma pessoa que ainda esteja cadastrada. Anote a pessoa e o relato.
2. Remova o vínculo, confirme e confira a lista e o selo após a atualização.
3. Abra a aba **Rede** do navegador.
4. Clique em **Adicionar**, selecione a mesma pessoa no mesmo relato, escolha um tipo e clique em **Salvar vínculo**.
5. Inspecione a resposta do `POST /records/{record_id}/involvements` e registre o código observado na evidência.

**Resultado esperado** — A API retorna erro `500` ao tentar recriar o vínculo removido por exclusão lógica. O toaster exibe uma notificação de erro, o vínculo continua ausente e o selo permanece com o valor exibido após a remoção.

**Resultado obtido** — Ao tentar vincular novamente a mesma pessoa, o toaster exibiu o erro de restrição retornado pela API com código 500. A lista e o selo permaneceram como estavam.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 13 | Vídeo  | [Vídeo](doc/tests/evidencia_13.webm) | Vídeo removendo pessoa do envolvimento com alerta de sucesso e erro ao tentar adicionar a mesma pessoa no envolvimento do relato |

### 14. Reutilizar uma pessoa em outro relato

**Passos**

1. Identifique uma pessoa com vínculo ativo em um relato.
2. Abra **Envolvidos** de outro relato onde ela nunca foi vinculada, selecione essa pessoa com um papel diferente e salve.
3. Confira ambos os relatos.

**Resultado esperado** — O novo vínculo aparece no segundo relato com o papel escolhido e o vínculo original continua no primeiro.

**Resultado obtido** — Ao vincular a mesma pessoa a outro relato, o toaster exibiu a mensagem de sucesso. O tipo de envolvimento no relato original permaneceu inalterado.

**Evidências** —

| Evidência    | Tipo   | Arquivo                              | Descrição                              |
|--------------|--------|--------------------------------------|--------------------------------------|
| Evidência 14 | Vídeo  | [Vídeo](doc/tests/evidencia_14.webm) | Vídeo adicionando pessoa em envolvimento de relato com alerta de sucesso e a mesma pessoa em envolvimento de outro relato permanece inalterado |
