# Encaixe (Nesting) — CorelDRAW

Script em JavaScript para o **CorelDRAW** que organiza os elementos selecionados dentro de uma área retangular, aproveitando o espaço ao máximo com o algoritmo **MaxRects** (o mesmo tipo de algoritmo usado para empacotar sprites e peças em chapas).

## O que ele faz

- Encaixa os elementos dentro do retângulo da área pelo **retângulo envolvente** de cada um (largura × altura).
- Mantém o **tamanho original** dos elementos — só reposiciona.
- **Gira 90°** quando isso ajuda no encaixe (pode ser desligado).
- Respeita um **espaçamento** configurável entre os elementos.
- Elementos que não couberem **ficam onde estão** e terminam **selecionados**, para você ver quais sobraram.
- Opcionalmente, apaga o retângulo da área no final.
- Tudo é feito em um único passo de desfazer (Ctrl+Z volta tudo).

## Requisitos

- CorelDRAW com suporte a scripts JavaScript (2019 ou mais recente; testado no CorelDRAW 2026).
- Funciona com qualquer unidade de documento — o espaçamento é lido **na unidade do documento** (em cm, `0.5` = meio centímetro; em mm, use `5` para 5 mm).

## Instalação

O CorelDRAW lê scripts do usuário a partir da pasta do perfil, não da pasta de instalação:

1. Pressione `Win + R`, digite `%AppData%\Corel` e pressione Enter.
2. Abra a pasta da sua versão (ex.: `CorelDRAW Graphics Suite 2026`), depois `Draw`.
3. Se não existir uma pasta `Scripts` dentro de `Draw`, crie uma.
4. Copie o arquivo `encaixe.js` para dentro de `Draw\Scripts`.
5. Feche e reabra o CorelDRAW. O script aparece em **Janela → Encaixes → Scripts → JavaScript → Scripts do Usuário**.

> Alternativa: crie uma nova macro JavaScript no painel Scripts, cole o conteúdo do arquivo no editor e salve com Ctrl+S.

## Como usar

1. Desenhe um **retângulo** do tamanho da área útil (ex.: a chapa, a folha, a área de corte).
   - Opcional: renomeie o retângulo para **`area`** no painel Objetos. Assim o script o reconhece mesmo que ele não seja o maior elemento. Sem o nome, o script usa o **maior elemento selecionado** como área.
2. Selecione o retângulo **junto com os elementos** que devem ser encaixados.
3. Rode o script pelo painel Scripts.
4. Os elementos são posicionados dentro da área; o que não couber fica no lugar, selecionado ao final.

## Configuração

No topo do arquivo ficam três ajustes. Para editar: clique com o botão direito no script no painel Scripts → **Editar**, ou abra o arquivo no Bloco de Notas. Use **ponto** como separador decimal (`0.5`, não `0,5`).

```js
var ESPACAMENTO = 0.5;    // respiro entre elementos, na unidade do documento
var PERMITIR_GIRAR = true; // girar 90 graus pra encaixar melhor
var APAGAR_AREA = false;   // apagar o retangulo da area no final
```

| Ajuste | O que faz | Valores |
|---|---|---|
| `ESPACAMENTO` | Distância entre os elementos, na unidade do documento. | Documento em cm: `0.5` = meio cm, `1` = 1 cm, `0.2` = 2 mm. Em mm: `5` = 5 mm, `10` = 1 cm. `0` = encostado. |
| `PERMITIR_GIRAR` | Se `true`, testa cada elemento também girado 90° e usa a orientação que encaixar melhor. | `true` / `false` |
| `APAGAR_AREA` | Se `true`, apaga o retângulo da área ao terminar. | `true` / `false` |

### Editando o comportamento

- **Ordem de encaixe:** os elementos são encaixados do maior para o menor (pelo maior lado, depois pela área). A ordenação fica em `itens.sort(...)` — encaixar os grandes primeiro costuma aproveitar melhor o espaço.
- **Critério de escolha da posição:** em `tentar(item)`, o script escolhe o espaço livre com a **menor sobra no lado curto** (heurística *best short side fit* do MaxRects). Trocar `Math.min` por `Math.max` muda para *best long side fit*; usar a área do espaço livre muda para *best area fit*.
- **Nome da área:** o nome reconhecido é `"area"` (sem diferenciar maiúsculas). Para usar outro nome, altere a comparação em `formas[i].Name.toLowerCase() === "area"`.

## Como funciona (resumo técnico)

1. O script identifica a área (elemento chamado `area` ou o maior selecionado) e coleta os demais elementos com largura e altura.
2. Mantém uma lista de **retângulos livres** dentro da área, começando com a área inteira.
3. Para cada elemento (do maior para o menor), procura o retângulo livre onde ele cabe — na orientação normal ou girado 90° — com a menor sobra no lado curto, já contando o espaçamento. O último elemento encostado na borda não precisa do respiro depois dele.
4. Ao posicionar, o espaço ocupado é **subtraído** da lista: cada retângulo livre que cruza o espaço usado é dividido em até quatro pedaços (esquerda, direita, acima, abaixo), e retângulos contidos em outros são removidos.
5. O elemento é girado (se for o caso) e ancorado pelo canto superior esquerdo na posição calculada. Quem não coube em nenhum espaço livre fica no lugar e é selecionado no final.

## Limitações conhecidas

- O encaixe é pelo **retângulo envolvente**: peças com formas muito irregulares (letras, formas côncavas) deixam espaços vazios dentro do próprio retângulo que o script não aproveita.
- Só gira em **90°** — não testa ângulos intermediários.
- Não cria novas áreas: o que não cabe na área desenhada sobra (selecionado) para você arrumar manualmente ou rodar de novo em outra área.
- O resultado é uma boa heurística, não o empacotamento matematicamente perfeito — em alguns casos, trocar a ordem ou rodar de novo com outro espaçamento melhora o aproveitamento.

## Licença

MIT — use, modifique e compartilhe livremente.
