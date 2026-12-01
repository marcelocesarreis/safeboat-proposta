/* ============================================================
   SAFEBOAT · Acordo de frota
   Proposta personalizada com contrato próprio (termos-acordo.html) e aceite
   digital do representante da empresa. Os dados do acordo — contratante,
   quantidades, valores, condições e a relação de embarcações — vêm do marcador
   #ACORDO=<base64 json> no campo kit da proposta (nada do cliente fica neste
   arquivo). Usado pela página da proposta, pelo contrato e pelo contrato assinado.
   ============================================================ */
(function (g) {
  'use strict';
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function brl(v) { return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }

  /* Lê o marcador #ACORDO= do campo kit. Devolve o objeto do acordo ou null. */
  function parse(kit) {
    var t = String(kit || '').split(' + ').find(function (k) { return k.indexOf('#ACORDO=') === 0; });
    if (!t) return null;
    try {
      var a = JSON.parse(decodeURIComponent(escape(atob(t.slice(8)))));
      return (a && a.razao && Number(a.n) > 0 && Number(a.mensal) > 0) ? a : null;
    } catch (e) { return null; }
  }

  /* Data por extenso no horário de Brasília (o aceite pode ser feito à noite). */
  function partesData(d) {
    var f = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d);
    var o = {}; f.forEach(function (x) { o[x.type] = x.value; });
    return o;
  }
  function dataExtenso(iso) {
    var o = partesData(iso ? new Date(iso) : new Date());
    return Number(o.day) + ' de ' + MESES[Number(o.month) - 1] + ' de ' + o.year;
  }
  function dataHora(iso) {
    var o = partesData(iso ? new Date(iso) : new Date());
    return ('0' + o.day).slice(-2) + '/' + ('0' + o.month).slice(-2) + '/' + o.year + ', às ' + o.hour + 'h' + o.minute + ' (horário de Brasília)';
  }

  /* CPF: 11 dígitos com os dois verificadores corretos. */
  function cpfValido(s) {
    var d = String(s || '').replace(/\D/g, '');
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    function dv(n) { var soma = 0; for (var i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i); var r = (soma * 10) % 11; return r === 10 ? 0 : r; }
    return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
  }
  function cpfFmt(s) {
    var d = String(s || '').replace(/\D/g, '');
    return d.length === 11 ? d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6, 9) + '-' + d.slice(9) : String(s || '');
  }

  /* Preenche o contrato (termos-acordo.html) com os dados do acordo.
     root = documento ou elemento que contém o contrato; A = acordo; prop = proposta;
     ac = aceite { nome, doc, email, at } ou null (contrato ainda não aceito). */
  function preencher(root, A, prop, ac) {
    var docu = root.ownerDocument || root;
    function set(campo, valor) {
      Array.prototype.forEach.call(root.querySelectorAll('[data-ac="' + campo + '"]'), function (el) {
        el.textContent = valor; el.classList.add('filled');
      });
    }
    function porId(id) { return root.querySelector('#' + id); }
    set('numero', String(prop.numero).padStart(4, '0'));
    set('razao', A.razao); set('marca', A.marca || A.razao); set('marcaCaps', String(A.marca || A.razao).toUpperCase());
    set('cnpj', A.cnpj); set('sede', A.sede);
    set('n', String(A.n)); set('nExt', A.nExt || '');
    set('mensal', brl(A.mensal)); set('mensalExt', A.mensalExt || '');
    set('ativRef', brl(A.ativRef)); set('ativRefExt', A.ativRefExt || '');
    set('instRef', brl(A.instRef)); set('instRefExt', A.instRefExt || '');
    set('multa', brl(A.multa)); set('multaExt', A.multaExt || '');
    set('meses', String(A.meses)); set('mesesExt', A.mesesExt || '');
    set('instPrev', A.instPrev || ''); set('instInicio', A.instInicio || '');
    set('signatario', A.signatario || '');
    set('anteriores', A.anteriores || 'prevalecem sobre a proposta comercial e sobre as tratativas anteriores');

    // Anexo I · relação de embarcações: [nome, modelo, ano, base, motorização]
    var tb = porId('acBarcos');
    if (tb) {
      while (tb.firstChild) tb.removeChild(tb.firstChild);
      (A.barcos || []).forEach(function (b, i) {
        var tr = docu.createElement('tr');
        [String(i + 1)].concat([0, 1, 2, 3, 4].map(function (k) { return b[k] || ''; })).forEach(function (txt) {
          var td = docu.createElement('td'); td.textContent = txt; tr.appendChild(td);
        });
        tb.appendChild(tr);
      });
    }
    var nota = porId('acBarcosNota');
    if (nota && A.barcosNota) nota.textContent = A.barcosNota;

    // Representante e assinatura eletrônica
    if (ac && ac.nome) {
      set('repNome', ac.nome); set('repCpf', cpfFmt(ac.doc)); set('repEmail', ac.email || '');
      set('dataExtenso', dataExtenso(ac.at));
      set('aceiteInfo', 'Aceite eletrônico registrado em ' + dataExtenso(ac.at) + ', por ' + ac.nome + ', CPF ' + cpfFmt(ac.doc) + ', em nome da CONTRATANTE.');
      var pend = porId('acPendente'); if (pend) pend.style.display = 'none';
    } else {
      var feito = porId('acAceite'); if (feito) feito.style.display = 'none';
    }
  }

  g.SBAcordo = { parse: parse, preencher: preencher, brl: brl, dataExtenso: dataExtenso, dataHora: dataHora, cpfValido: cpfValido, cpfFmt: cpfFmt };
})(window);
