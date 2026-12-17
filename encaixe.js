// ============================================================
// ENCAIXE (NESTING) - CorelDRAW JavaScript
// Organiza os elementos selecionados dentro de um retangulo,
// aproveitando o espaco ao maximo (algoritmo MaxRects).
//
// Como usar:
// 1. Desenhe um retangulo do tamanho da area util.
//    (Opcional: renomeie ele para "area" - assim o script
//     reconhece ele mesmo que nao seja o maior elemento.)
// 2. Selecione o retangulo JUNTO com os elementos.
// 3. Rode este script (Window > Dockers > Scripts >
//    JavaScript > User Scripts).
//
// Os elementos mantem o tamanho original; so sao
// reposicionados, girando 90 graus quando ajuda no encaixe.
// Elementos que nao couberem ficam onde estao e terminam
// selecionados, pra voce ver quais sobraram.
// ============================================================

// --- Ajustes -------------------------------------------------
var ESPACAMENTO = 0.5; // respiro entre elementos, na unidade do documento
// documento em cm: 1 = 1 cm | em mm: use 10
var PERMITIR_GIRAR = true; // girar 90 graus pra encaixar melhor
var APAGAR_AREA = false; // apagar o retangulo da area no final
// -------------------------------------------------------------

function encaixar() {
  var doc = host.ActiveDocument;
  var sel = host.ActiveSelection;
  if (!sel || !sel.Shapes || sel.Shapes.Count < 2) {
    return; // precisa do retangulo + pelo menos 1 elemento
  }

  // Coleta as formas selecionadas
  var formas = [];
  for (var i = 1; i <= sel.Shapes.Count; i++) {
    formas.push(sel.Shapes.Item(i));
  }

  // Identifica a area: forma chamada "area" ou a maior de todas
  var area = null;
  for (var i = 0; i < formas.length; i++) {
    if (formas[i].Name && formas[i].Name.toLowerCase() === "area") {
      area = formas[i];
      break;
    }
  }
  if (!area) {
    area = formas[0];
    for (var i = 1; i < formas.length; i++) {
      var a = formas[i].SizeWidth * formas[i].SizeHeight;
      var b = area.SizeWidth * area.SizeHeight;
      if (a > b) area = formas[i];
    }
  }

  var areaLeft = area.LeftX;
  var areaTop = area.TopY;
  var areaW = area.SizeWidth;
  var areaH = area.SizeHeight;

  // Itens a encaixar (todos menos a area), do maior pro menor
  var itens = [];
  for (var i = 0; i < formas.length; i++) {
    if (formas[i] === area) continue;
    itens.push({
      shape: formas[i],
      w: formas[i].SizeWidth,
      h: formas[i].SizeHeight,
    });
  }
  itens.sort(function (a, b) {
    return Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h;
  });

  // --- MaxRects: lista de retangulos livres ----------------
  // Coordenadas locais: x a partir da esquerda da area,
  // y a partir do topo da area, crescendo pra baixo.
  var livres = [{ x: 0, y: 0, w: areaW, h: areaH }];

  function contem(a, b) {
    // a contem b?
    return (
      b.x >= a.x &&
      b.y >= a.y &&
      b.x + b.w <= a.x + a.w &&
      b.y + b.h <= a.y + a.h
    );
  }
  function cruza(a, b) {
    return (
      a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
    );
  }
  function dividir(usado) {
    var novos = [];
    for (var i = 0; i < livres.length; i++) {
      var f = livres[i];
      if (!cruza(f, usado)) {
        novos.push(f);
        continue;
      }
      // esquerda
      if (usado.x > f.x)
        novos.push({ x: f.x, y: f.y, w: usado.x - f.x, h: f.h });
      // direita
      if (usado.x + usado.w < f.x + f.w)
        novos.push({
          x: usado.x + usado.w,
          y: f.y,
          w: f.x + f.w - (usado.x + usado.w),
          h: f.h,
        });
      // acima
      if (usado.y > f.y)
        novos.push({ x: f.x, y: f.y, w: f.w, h: usado.y - f.y });
      // abaixo
      if (usado.y + usado.h < f.y + f.h)
        novos.push({
          x: f.x,
          y: usado.y + usado.h,
          w: f.w,
          h: f.y + f.h - (usado.y + usado.h),
        });
    }
    // remove retangulos contidos em outros
    livres = novos.filter(function (r, idx) {
      if (r.w <= 0 || r.h <= 0) return false;
      for (var j = 0; j < novos.length; j++) {
        if (j !== idx && contem(novos[j], r)) return false;
      }
      return true;
    });
  }

  function tentar(item) {
    // procura o melhor encaixe (menor sobra no lado curto)
    var melhor = null;
    var orientacoes = [{ w: item.w, h: item.h, girar: false }];
    if (PERMITIR_GIRAR && item.w !== item.h)
      orientacoes.push({ w: item.h, h: item.w, girar: true });

    for (var o = 0; o < orientacoes.length; o++) {
      var pw = orientacoes[o].w + ESPACAMENTO;
      var ph = orientacoes[o].h + ESPACAMENTO;
      for (var i = 0; i < livres.length; i++) {
        var f = livres[i];
        // o ultimo elemento encostado na borda nao precisa
        // do respiro depois dele
        var cabeW = pw <= f.w + ESPACAMENTO && orientacoes[o].w <= f.w;
        var cabeH = ph <= f.h + ESPACAMENTO && orientacoes[o].h <= f.h;
        if (cabeW && cabeH) {
          var sobra = Math.min(f.w - pw, f.h - ph);
          if (!melhor || sobra < melhor.sobra) {
            melhor = {
              x: f.x,
              y: f.y,
              sobra: sobra,
              girar: orientacoes[o].girar,
              w: orientacoes[o].w,
              h: orientacoes[o].h,
            };
          }
        }
      }
    }
    if (melhor) {
      dividir({
        x: melhor.x,
        y: melhor.y,
        w: melhor.w + ESPACAMENTO,
        h: melhor.h + ESPACAMENTO,
      });
    }
    return melhor;
  }
  // -----------------------------------------------------------

  var sobraram = [];
  try {
    doc.BeginCommandGroup("Encaixe");
  } catch (e) {}
  try {
    doc.Optimization = true;
  } catch (e) {}

  for (var i = 0; i < itens.length; i++) {
    var item = itens[i];
    var pos = tentar(item);
    if (!pos) {
      sobraram.push(item.shape);
      continue;
    }
    if (pos.girar) item.shape.Rotate(90);
    item.shape.LeftX = areaLeft + pos.x;
    item.shape.TopY = areaTop - pos.y;
  }

  if (APAGAR_AREA) area.Delete();

  try {
    doc.Optimization = false;
  } catch (e) {}
  try {
    doc.EndCommandGroup();
  } catch (e) {}

  // deixa selecionado so o que nao coube
  try {
    doc.ClearSelection();
    for (var i = 0; i < sobraram.length; i++) sobraram[i].Selected = true;
  } catch (e) {}
}

encaixar();
