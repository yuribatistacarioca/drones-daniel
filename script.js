/* =========================================================
   Daniel Lima — Filmagem aérea
   GSAP + ScrollTrigger + Lenis (CDN)

   >>> ÚNICO LUGAR PARA TROCAR O NÚMERO OU A MENSAGEM: <<<
   ========================================================= */

const CONFIG = {
  whatsapp: '5512982186806',                 // 55 + DDD + número, só dígitos
  msg: 'Olá, Daniel! Vim pelo site e gostaria de um orçamento de filmagem aérea.'
};

const REDUZIR = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINO    = matchMedia('(pointer: fine)').matches;
const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

const linkWa = (t = CONFIG.msg) =>
  `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`;

document.documentElement.classList.add('js');
$('#ano').textContent = new Date().getFullYear();

/* Um destino (o WhatsApp) com mensagem própria por seção: o Daniel
   recebe a conversa já sabendo de onde a pessoa veio. */
$$('[data-wa]').forEach((a) => {
  a.href = linkWa(a.dataset.msg || CONFIG.msg);
  a.target = '_blank';
  a.rel = 'noopener';
});

/* =========================================================
   MÍDIA AUSENTE — espaço marcado, nunca ícone quebrado

   Roda DEPOIS da abertura, não junto com ela. São 9 sondagens de
   rede que, no fim, mandam cada vídeo buscar metadados: fazer isso
   enquanto a logo anima disputa a mesma thread e engasga a animação.
   ========================================================= */
function sondarMidia() {
  $$('.midia video, .midia img').forEach((el) => {
    const fig = el.closest('.midia');
    const nome = fig?.querySelector('figcaption')?.textContent.trim() || 'mídia';
    const vazio = () => {
      fig.classList.add('is-vazio');
      fig.dataset.falta = `falta o arquivo\n${nome}`;
    };
    el.addEventListener('error', vazio, { once: true });
    /* só pergunta se o arquivo existe. NÃO muda o preload para
       "metadata": isso mandava os 8 vídeos baixarem de uma vez no
       instante em que o site aparece, e era o que sobrecarregava a
       decodificação. Quem carrega cada vídeo é o observador de
       visibilidade, na hora em que ele entra na tela. */
    fetch(el.getAttribute('src'), { method: 'HEAD' })
      .then((r) => { if (!r.ok) throw 0; })
      .catch(vazio);
  });
}

/* A logo é ESTÁTICA, de propósito.
   Havia aqui uma inclinação 3D que seguia o cursor. Ela denunciava a
   borda retangular da imagem a cada movimento do mouse e fazia a marca
   parecer uma foto colada na página. A única coisa que se mexe na logo
   é a faixa de luz da abertura. */

/* =========================================================
   ABERTURA — a luz percorre o contorno e o site aparece
   ========================================================= */
const pre = $('#pre');
let lenis = null;                       // criado em iniciarResto()
document.body.classList.add('is-travado');
scrollTo(0, 0);

let revelou = false;
function revelar() {
  if (revelou) return;
  revelou = true;
  document.body.classList.remove('is-travado');
  /* zerar DE NOVO aqui: travar o corpo impede a rolagem, mas não desfaz
     a posição que o navegador já tinha restaurado antes do preloader */
  scrollTo(0, 0);
  pre?.classList.add('is-fim');
  setTimeout(() => pre?.remove(), 700);

  /* A montagem pesada entra DEPOIS da animação e em FATIAS, uma por
     quadro. Tudo de uma vez travava ~150ms justo quando o site aparece
     — o pior momento possível para engasgar. */
  const fila = [
    iniciarResto,
    montarReveals,
    animarFrentes,
    sondarMidia,
    () => { lenis?.scrollTo(0, { immediate: true }); window.ScrollTrigger?.refresh(); }
  ];
  const proximo = () => {
    const passo = fila.shift();
    if (!passo) return;
    passo();
    requestAnimationFrame(proximo);
  };
  requestAnimationFrame(proximo);
}

addEventListener('load', () => {
  if (REDUZIR || !window.gsap) { revelar(); return; }

  const luzD = $('#preD .cromo__luz');

  /* dois quadros de folga: dá tempo de o navegador terminar o primeiro
     desenho e decodificar a imagem antes de a animação começar — sem
     isso o primeiro passo sai picotado */
  requestAnimationFrame(() => requestAnimationFrame(() => {
    gsap.timeline({ onComplete: revelar })
      .from('#preD', { scale: .9, opacity: 0, duration: .8, ease: 'power2.out' })
      /* a luz varre o metal */
      .fromTo(luzD, { xPercent: -130 }, { xPercent: 130, duration: 1.15, ease: 'sine.inOut' }, '-=.4')
      /* a faixa sai de cena assim que termina: misturar camadas (overlay)
         enquanto o conjunto some em opacidade é caro, e era isso que
         picotava o último trecho */
      .set(luzD, { display: 'none' })
      /* respiro curto e some */
      .to('#preD', { opacity: 0, scale: 1.03, duration: .5, ease: 'power2.in' }, '+=.1');
  }));

  /* rede de segurança: aba em segundo plano congela o rAF e a
     abertura nunca terminaria */
  setTimeout(revelar, 6000);
});

/* =========================================================
   REVELAÇÃO AO ROLAR
   Fica separada porque é o bloco mais caro: cria um gatilho de
   rolagem por elemento. Roda no seu próprio quadro.
   ========================================================= */
/* ---------- quatro frentes: a mira trava em cada cartao ----------
   Os cartoes sobem em sequencia, a varredura desce e os cantos fecham,
   um alvo de cada vez. Sem GSAP, tudo aparece travado de uma vez. */
function animarFrentes() {
  const cartoes = $$('.card[data-frente]');
  if (!cartoes.length) return;

  const travar = (c, atraso) => {
    /* a varredura precisa saber a altura do cartao pra descer ate o fim */
    c.style.setProperty('--h', c.offsetHeight + 'px');
    setTimeout(() => {
      c.classList.add('is-travado', 'is-varrendo');
      const n = $('.card__n', c);
      if (n) rolarNumero(n);
    }, atraso);
  };

  if (REDUZIR || !window.gsap || !window.ScrollTrigger) {
    cartoes.forEach((c) => {
      c.style.opacity = 1;
      c.style.transform = 'none';
      c.classList.add('is-travado');
    });
    return;
  }

  gsap.to(cartoes, {
    opacity: 1, y: 0, duration: .7, ease: 'power3.out', stagger: .14,
    scrollTrigger: {
      trigger: $('#frentes'), start: 'top 80%', once: true,
      onEnter: () => cartoes.forEach((c, i) => travar(c, 220 + i * 140)),
    },
  });
}

/* o numero gira ate parar no valor certo, como um instrumento assentando */
function rolarNumero(el) {
  const alvo = parseInt(el.dataset.alvo, 10);
  if (!alvo || REDUZIR) return;
  let i = 0;
  const giro = setInterval(() => {
    i++;
    el.textContent = String(Math.min(i, alvo)).padStart(2, '0');
    if (i >= alvo) clearInterval(giro);
  }, 90);
}

function montarReveals() {
  const alvos = $$('[data-rev]');
  if (REDUZIR || !window.gsap || !window.ScrollTrigger) {
    alvos.forEach((el) => {
      if (window.gsap) gsap.set(el, { opacity: 1, y: 0 });
      else { el.style.opacity = 1; el.style.transform = 'none'; }
    });
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  alvos.forEach((el) => {
    gsap.to(el, {
      opacity: 1, y: 0, duration: .9, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });
}

/* =========================================================
   RESTO DA PÁGINA
   ========================================================= */
function iniciarResto() {
  /* ---- rolagem suave ---- */
  if (!REDUZIR && window.Lenis) {
    lenis = new Lenis({ duration: 1.05, smoothWheel: true, touchMultiplier: 1.6 });
    if (window.gsap && window.ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);   // sem isto, engasga ao voltar para a aba
    } else {
      const passo = (t) => { lenis.raf(t); requestAnimationFrame(passo); };
      requestAnimationFrame(passo);
    }
  }

  /* âncoras internas: com Lenis ativo, scrollIntoView não funciona */
  $$('a[href^="#"]:not([href="#"])').forEach((a) => {
    a.addEventListener('click', (e) => {
      const alvo = document.querySelector(a.getAttribute('href'));
      if (!alvo) return;
      e.preventDefault();
      lenis ? lenis.scrollTo(alvo, { offset: -70 })
            : alvo.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---- números que contam ---- */
  const contar = (el) => {
    const alvo = Number(el.dataset.contar);
    if (REDUZIR || !window.gsap) { el.textContent = alvo.toLocaleString('pt-BR'); return; }
    const v = { n: 0 };
    gsap.to(v, {
      n: alvo, duration: 1.6, ease: 'power2.out',
      onUpdate: () => { el.textContent = Math.round(v.n).toLocaleString('pt-BR'); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true }
    });
  };
  $$('[data-contar]').forEach(contar);

  /* ---- header de vidro: sentinela de 1px no topo ----
     Observar a seção inteira deixaria o header transparente enquanto o
     hero estivesse à vista, e a marca ficava por cima do título. */
  const topo = $('.topo');
  if (topo && 'IntersectionObserver' in window) {
    const s = document.createElement('span');
    s.setAttribute('aria-hidden', 'true');
    s.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:80px;pointer-events:none';
    document.body.prepend(s);
    new IntersectionObserver(([e]) => topo.classList.toggle('is-vidro', !e.isIntersecting)).observe(s);
  }

  /* ---- ação fixa: entra após o hero, some no orçamento ---- */
  const fixo = $('.fixo'), hero = $('.hero'), orc = $('#orcamento');
  if (fixo && hero && orc && 'IntersectionObserver' in window) {
    let passou = false, noOrc = false;
    const sinc = () => fixo.classList.toggle('is-on', passou && !noOrc);
    new IntersectionObserver(([e]) => { passou = !e.isIntersecting; sinc(); },
      { rootMargin: '-55% 0px 0px 0px' }).observe(hero);
    new IntersectionObserver(([e]) => { noOrc = e.isIntersecting; sinc(); },
      { rootMargin: '0px 0px -20% 0px' }).observe(orc);
  }

  /* ---- vídeos: preview mudo só quando visível ---- */
  if ('IntersectionObserver' in window) {
    const olho = new IntersectionObserver((es) => {
      es.forEach((e) => {
        const v = e.target;
        if (v.closest('.obra')) return;          // os da grade tocam no hover
        e.isIntersecting ? v.play?.().catch(() => {}) : v.pause?.();
      });
    }, { rootMargin: '10% 0px' });
    $$('.midia video').forEach((v) => olho.observe(v));
  }

  /* preview no hover, pausa ao sair: bateria e dados não são infinitos */
  $$('.obra').forEach((o) => {
    const v = o.querySelector('video');
    if (!v) return;
    o.addEventListener('pointerenter', () => v.play?.().catch(() => {}));
    o.addEventListener('pointerleave', () => { v.pause?.(); v.currentTime = 0; });
  });

  /* ---- carrossel de nichos ----
     Trocar de nicho move a pista e troca a coleção mostrada abaixo.
     A posição é calculada a cada vez (não guardada) porque a largura
     dos cartões é relativa à tela e muda ao girar o aparelho. */
  const pista = $('#pista');
  const nichos = $$('.nicho');
  const pontos = $('#pontos');

  if (pista && nichos.length) {
    let atual = 0;

    nichos.forEach((_, i) => {
      const p = document.createElement('button');
      p.className = 'ponto' + (i === 0 ? ' is-ativo' : '');
      p.type = 'button';
      p.setAttribute('role', 'tab');
      p.setAttribute('aria-label', `Nicho ${i + 1}`);
      p.addEventListener('click', () => irPara(i));
      pontos.appendChild(p);
    });

    function irPara(i) {
      atual = (i + nichos.length) % nichos.length;
      const card = nichos[atual];
      /* centraliza o cartão ativo na tela */
      const desloca = card.offsetLeft - (pista.parentElement.clientWidth - card.offsetWidth) / 2;
      pista.style.transform = `translateX(${-desloca}px)`;

      nichos.forEach((n, k) => n.classList.toggle('is-ativo', k === atual));
      $$('.ponto', pontos).forEach((p, k) => p.classList.toggle('is-ativo', k === atual));

      window.ScrollTrigger?.refresh();
    }

    /* clicar num cartão lateral traz ele para o centro */
    nichos.forEach((n, i) => n.addEventListener('click', () => { if (i !== atual) irPara(i); }));
    $('#ant')?.addEventListener('click', () => irPara(atual - 1));
    $('#prox')?.addEventListener('click', () => irPara(atual + 1));
    /* ---- álbum do nicho ----
       Os vídeos ficam guardados. O botão do cartão abre o álbum daquele
       nicho por cima da página, como se fosse outra página do site. */
    const album = $('#album');

    function abrirAlbum(cat, titulo) {
      if (!album) return;
      let n = 0;
      $$('.obra').forEach((o) => {
        const fora = o.dataset.cat !== cat;
        o.classList.toggle('is-fora', fora);
        if (!fora) n++;
      });
      $('#albumNome').textContent = titulo;
      $('#albumQtd').textContent = n === 1 ? '1 trabalho' : n + ' trabalhos';

      album.hidden = false;
      album.setAttribute('aria-hidden', 'false');
      $('.album__corpo', album).scrollTop = 0;
      lenis?.stop();
      requestAnimationFrame(() => album.classList.add('is-aberto'));
      $('#albumVoltar')?.focus();
    }

    function fecharAlbum() {
      if (!album || album.hidden) return;
      album.classList.remove('is-aberto');
      lenis?.start();
      setTimeout(() => {
        album.hidden = true;
        album.setAttribute('aria-hidden', 'true');
      }, 350);
      /* se um vídeo estava tocando no modal, ele para junto */
      $$('.obra video').forEach((v) => v.pause());
    }

    $$('.nicho__btn').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = b.closest('.nicho');
      abrirAlbum(card.dataset.nicho, card.querySelector('h3').textContent);
    }));
    $('#albumVoltar')?.addEventListener('click', fecharAlbum);
    addEventListener('keydown', (e) => {
      /* com o vídeo aberto, Esc fecha só o vídeo; o álbum continua */
      if (e.key === 'Escape' && $('#modal')?.hidden !== false) fecharAlbum();
    });

    addEventListener('resize', () => irPara(atual));
    irPara(0);
  }

  /* ---- modal de vídeo ---- */
  const modal = $('#modal'), mv = $('#modalVideo'), mt = $('#modalTitulo');
  let focoAnterior = null;

  function abrirModal(src, titulo) {
    focoAnterior = document.activeElement;
    mv.src = src; mt.textContent = titulo || '';
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('is-aberto'));
    document.body.classList.add('is-travado');
    lenis?.stop();
    mv.play?.().catch(() => {});
    $('#modalFechar').focus();
  }
  function fecharModal() {
    modal.classList.remove('is-aberto');
    document.body.classList.remove('is-travado');
    lenis?.start();
    mv.pause?.();
    setTimeout(() => { modal.hidden = true; mv.removeAttribute('src'); mv.load(); }, 350);
    focoAnterior?.focus();
  }

  $$('.obra').forEach((o) => {
    o.addEventListener('click', () => abrirModal(o.dataset.video, o.dataset.titulo));
  });
  /* >>> SEU SHOWREEL COMPLETO (com áudio) AQUI <<< */
  $('#abrirShowreel')?.addEventListener('click',
    () => abrirModal('assets/showreel-completo.mp4', 'Showreel — Daniel Lima'));

  $('#modalFechar').addEventListener('click', fecharModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) fecharModal(); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) fecharModal();
  });

  /* ---- formulário: monta a mensagem e abre o WhatsApp ---- */
  const form = $('#form');
  if (form) {
    const erro = $('#formErro');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = (id) => $(id).value.trim();
      const obrig = [['#fNome', 'nome'], ['#fTipo', 'tipo de projeto'], ['#fLocal', 'local']];

      $$('.campo').forEach((c) => c.classList.remove('is-erro'));
      const faltando = obrig.filter(([id]) => !val(id));
      if (faltando.length) {
        faltando.forEach(([id]) => $(id).closest('.campo').classList.add('is-erro'));
        erro.textContent = `Falta preencher: ${faltando.map(([, r]) => r).join(', ')}.`;
        erro.hidden = false;
        $(faltando[0][0]).focus();
        return;
      }
      erro.hidden = true;

      const l = ['Olá, Daniel! Vim pelo site.', '',
        `Nome: ${val('#fNome')}`,
        `Projeto: ${val('#fTipo')}`,
        `Local: ${val('#fLocal')}`];
      if (val('#fData')) l.push(`Quando: ${val('#fData')}`);
      if (val('#fObs'))  l.push('', `Mensagem: ${val('#fObs')}`);
      l.push('', 'Pode me passar um orçamento?');

      open(linkWa(l.join('\n')), '_blank', 'noopener');
    });
  }
}
