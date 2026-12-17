# Encaixe por Contorno — CorelDRAW

Script em JavaScript para o **CorelDRAW** que organiza (faz *nesting* de) elementos gráficos dentro de uma área retangular, calculando o **formato real de cada elemento (seu contorno)** em vez do retângulo envolvente. Assim, peças com formas complicadas — letras, formas côncavas, desenhos vazados — se encaixam aproveitando os espaços vazios umas das outras.

## O que ele faz

- Lê o contorno real de cada elemento a partir dos nós da curva (incluindo subcaminhos, como o vazado interno de letras como "O" e "A").
- Testa rotações de **15° em 15°, nos 360°**, para achar o giro que melhor encaixa cada peça.
- Mantém o **tamanho original** dos elementos — só reposiciona e gira.
- Respeita um **espaçamento mínimo** entre as peças (padrão: 0,5 cm).
- Se os elementos não couberem na área, **duplica a área à direita** ("area 2", "area 3"...) e continua encaixando nela, quantas vezes for preciso.
- Elementos maiores que a própria área não são movidos: ficam **selecionados ao final**, para você ver o que sobrou.
- Tudo é feito em um único passo de desfazer (Ctrl+Z volta tudo).

## Requisitos

- CorelDRAW com suporte a scripts JavaScript (2019 ou mais recente; testado no CorelDRAW 2026).
- Documento com unidade em **centímetros (cm)** — os valores de configuração do script são lidos na unidade do documento.
- Elementos **convertidos em curvas** para o cálculo pelo contorno (texto: selecione e pressione Ctrl+Q). Texto não convertido e bitmaps são tratados pelo retângulo envolvente.

## Instalação

O CorelDRAW lê scripts do usuário a partir da pasta do perfil, não da pasta de instalação:

1. Pressione `Win + R`, digite `%AppData%\Corel` e pressione Enter.
2. Abra a pasta da sua versão (ex.: `CorelDRAW Graphics Suite 2026`), depois `Draw`.
3. Se não existir uma pasta `Scripts` dentro de `Draw`, crie uma.
4. Copie o arquivo `encaixe-contorno.js` para dentro de `Draw\Scripts`.
5. Feche e reabra o CorelDRAW. O script aparece em **Janela → Encaixes → Scripts → JavaScript → Scripts do Usuário**.

> Alternativa: crie uma nova macro JavaScript no painel Scripts, cole o conteúdo do arquivo no editor e salve com Ctrl+S.

## Como usar

1. Desenhe um **retângulo** do tamanho da área onde as peças devem caber (ex.: a chapa, a folha, a área de corte).
   - Opcional: renomeie o retângulo para **`area`** no painel Objetos. Se nenhum elemento tiver esse nome, o script usa o **maior elemento selecionado** como área.
2. Selecione o retângulo **junto com todos os elementos** que devem ser encaixados.
3. Rode o script pelo painel Scripts.
4. As peças são posicionadas dentro da área; se faltar espaço, novas áreas são criadas à direita. O que não couber de jeito nenhum (maior que a área) fica selecionado ao final.

## Configuração

No topo do arquivo ficam três ajustes. Para editar: clique com o botão direito no script no painel Scripts → **Editar**, ou abra o arquivo no Bloco de Notas. Use **ponto** como separador decimal (`0.5`, não `0,5`).

```js
var ESPACAMENTO = 0.5;   // respiro mínimo entre peças, em cm
var PASSO_GIRO = 15;     // testa giros de 15 em 15 graus
var RESOLUCAO = 0.2;     // célula do cálculo, em cm (0.2 = 2 mm)
```

| Ajuste | O que faz | Valores sugeridos |
|---|---|---|
| `ESPACAMENTO` | Distância mínima entre peças (e das bordas). É um mínimo: em alguns pontos o respiro real fica um pouco maior, nunca menor. | `0.5` (meio cm), `1` (1 cm), `0.2` (2 mm) |
| `PASSO_GIRO` | De quantos em quantos graus o script testa girar cada peça. Menor = encaixe mais fino, porém mais lento. | `15` (padrão), `5` (fino/lento), `90` (só giros retos) |
| `RESOLUCAO` | Precisão do cálculo do contorno. Menor = mais preciso e bem mais lento. | `0.2` (padrão), `0.1` (fino/muito lento) |

### Editando o comportamento

- **Preferir giros retos:** em `melhorPosicao`, há uma penalidade leve para ângulos que não são múltiplos de 90° (`resto * 0.5`). Aumente esse peso para o script evitar giros "tortos"; zere para tratar todos os ângulos igual.
- **Distância entre as áreas duplicadas:** em `encaixarContorno`, o deslocamento é `area.SizeWidth + 2` (2 cm de folga entre áreas). Altere o `2` se quiser áreas mais juntas ou afastadas.
- **Ordem de encaixe:** as peças são encaixadas da maior para a menor (por área real do contorno). A ordenação fica em `itens.sort(...)`.

## Como funciona (resumo técnico)

1. Para cada elemento, o script lê os nós da curva (`shape.Curve.SubPaths`) e monta polígonos do contorno, relativos ao centro da peça. Grupos são lidos filho a filho; sem curva acessível, usa o retângulo envolvente.
2. Cada polígono é girado nos ângulos testados e **rasterizado** numa grade de células de `RESOLUCAO` cm. Uma célula conta como ocupada se qualquer parte dela toca a peça (4 amostras por célula), e a máscara é dilatada pelo espaçamento mais uma célula de folga — é isso que garante que as peças nunca se encostem nem saiam da área.
3. A área vira uma grade de ocupação. Cada peça, da maior para a menor, procura a posição mais alta e mais à esquerda onde sua máscara cabe, em qualquer giro testado.
4. Ao posicionar, a peça é girada em torno do próprio centro e ancorada pelo canto superior esquerdo da caixa envolvente já girada — a mesma âncora usada no cálculo.

## Limitações conhecidas

- O contorno é aproximado pelo polígono dos nós: a "barriga" de uma curva entre dois nós pode passar um pouco do calculado. O espaçamento padrão de 0,5 cm cobre isso na prática; evite espaçamento zero com peças muito curvas.
- Texto não convertido em curvas e bitmaps usam o retângulo envolvente.
- Com muitas peças grandes, o cálculo pode demorar alguns segundos (é o preço de testar 24 giros por peça). Aumente `PASSO_GIRO` ou `RESOLUCAO` se ficar lento.
- O resultado prioriza **nunca sobrepor nem ultrapassar a área**; em troca, pode sobrar um pouco mais de espaço que o mínimo entre algumas peças — ajuste fino manual é fácil depois.

## Licença

MIT — use, modifique e compartilhe livremente.
