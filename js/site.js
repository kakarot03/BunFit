(() => {
  const root = document.documentElement;
  const top = document.getElementById('top');
  const setHeader = () => top.classList.toggle('solid', window.scrollY > 24);
  setHeader();
  window.addEventListener('scroll', setHeader, { passive: true });

  const reveal = () => root.classList.remove('pre');

  // Without GSAP, or with reduced motion, the page stays a plain readable column.
  if (!window.gsap || !window.ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) { reveal(); return; }

  root.classList.add('motion');
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  if (window.Lenis) {
    const lenis = new Lenis({ lerp: .1, anchors: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', e => {
      const link = e.target.closest('a[href^="#"]');
      const target = link && $(link.getAttribute('href'));
      if (!target || link.classList.contains('skip')) return;
      e.preventDefault();
      history.pushState(null, '', link.getAttribute('href'));
      lenis.scrollTo(target, { duration: 1.4 });
    });
  }

  const stage = $('.open-stage');
  const golden = $('.bun-g');
  const charcoal = $('.bun-k');
  const spots = { hero: $('.at-hero'), g: $('.at-g'), k: $('.at-k'), half: $('.at-half') };

  // Each bun is moved onto a marker that CSS positions, so every breakpoint only needs CSS.
  const spot = name => {
    const s = stage.getBoundingClientRect();
    const r = spots[name].getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, scale: r.width / golden.offsetWidth };
  };
  const at = name => ({ x: () => spot(name).x, y: () => spot(name).y, scale: () => spot(name).scale });
  const offRight = { x: () => stage.offsetWidth * 1.08, y: () => spot('k').y, scale: () => spot('k').scale };

  const [ask, answer] = $$('.pair-title .line-in');
  const lids = $$('.bun-layers .bun-top');
  const HIDDEN = { yPercent: 125 };

  /* Opening: bottom bun, then butter, then the lid. It only touches .bun-drop, the shadow and the copy. */
  gsap.set(golden, at('hero'));
  root.classList.add('opening');
  reveal();

  const drop = $('.bun-drop');
  const [bottom, butter, lid] = ['.bun-bottom', '.bun-fill', '.bun-top'].map(s => $(s, drop));
  const goldenBody = $('.bun-body', golden);
  const above = () => -(spot('hero').y / spot('hero').scale + golden.offsetHeight * 1.05);
  const settle = () => {
    root.classList.remove('opening');
    gsap.set(goldenBody, { clearProps: 'opacity' });
  };

  const intro = gsap.timeline({ onComplete: settle, defaults: { ease: 'power3.out' } })
    .set(goldenBody, { opacity: 0 }, 0)
    .from($$('.h1 .line-in'), { ...HIDDEN, duration: 1, stagger: .1 }, .1)
    .from($('.bun-shadow', golden), { opacity: 0, scaleX: .35, duration: .5, ease: 'power2.in' }, .15)
    .from(bottom, { y: above, rotation: -5, duration: .5, ease: 'power2.in' }, .15)
    .to(bottom, { scaleY: .94, duration: .08, ease: 'power1.out' }, .65)
    .to(bottom, { scaleY: 1, duration: .35, ease: 'back.out(3)' }, .73)
    .from(butter, { y: above, rotation: 6, scaleY: 1.12, duration: .5, ease: 'power2.in' }, .8)
    .to(butter, { scaleY: .72, scaleX: 1.035, duration: .1, ease: 'power1.out' }, 1.3)
    .to(butter, { scaleY: 1, scaleX: 1, duration: .55, ease: 'elastic.out(1, .45)' }, 1.4)
    .to(bottom, { scaleY: .97, duration: .08, yoyo: true, repeat: 1 }, 1.3)
    .from(lid, { y: above, rotation: 7, duration: .55, ease: 'power2.in' }, 1.5)
    .to(drop, { scaleY: .95, duration: .08, ease: 'power1.out' }, 2.05)
    .to(goldenBody, { opacity: 1, duration: .14, ease: 'none' }, 2.05)
    .fromTo(goldenBody, { scaleY: .95, transformOrigin: '50% 100%' }, { scaleY: 1, duration: .6, ease: 'elastic.out(1, .4)' }, 2.13)
    .set(drop, { autoAlpha: 0 }, 2.2)
    .from('.hero-copy .lede, .hero-act, .hero-note-in', { opacity: 0, y: 18, duration: .8, stagger: .1 }, .75);

  /* Scroll: hero bun, side by side, then half and half */
  const facts = $$('.motion .fact');
  const buildScene = () => {
    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: {
        trigger: '.open', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true,
        onUpdate: self => { if (self.progress > .002 && intro.progress() < 1) intro.progress(1); },
        onRefresh: self => { if (!self.progress) gsap.set(golden, at('hero')); }
      }
    });
    tl.fromTo('.hero-copy', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -90, duration: .8, ease: 'power1.in' }, .1)
      .fromTo('.hero-note', { autoAlpha: 1 }, { autoAlpha: 0, duration: .4, immediateRender: false }, .1)
      .fromTo(golden, at('hero'), { ...at('g'), duration: 1.7, immediateRender: false }, .2)
      .fromTo(charcoal, offRight, { ...at('k'), duration: 1.6 }, .5)
      .fromTo(ask, HIDDEN, { yPercent: 0, duration: .6, ease: 'power3.out' }, 1.4)
      .to('.bun-layers', { autoAlpha: 1, duration: .03, ease: 'none' }, 2.1)
      .to('.bun-whole', { opacity: 0, duration: .14, ease: 'none' }, 2.13)
      .fromTo(lids, { y: 0, rotation: 0 }, { y: () => -golden.offsetHeight * .17, rotation: 3, duration: .8, stagger: .1 }, 2.13)
      .fromTo('.bun-name', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .4, stagger: .1 }, 2.1)
      .fromTo(facts, { opacity: 0 }, { opacity: 1, duration: .4, stagger: .1 }, 2.5)
      .fromTo('.fact-line', { scaleX: 0 }, { scaleX: 1, duration: .5, stagger: .1 }, 2.5)
      .fromTo('.fact-dot', { scale: 0 }, { scale: 1, duration: .25, stagger: .1 }, 2.85)
      .to([...facts, ...$$('.bun-name')], { opacity: 0, duration: .4 }, 5)
      .to(lids, { y: 0, rotation: 0, duration: .5, ease: 'power2.in' }, 5.1)
      .to('.bun-whole', { opacity: 1, duration: .14, ease: 'none' }, 5.5)
      .to('.bun-layers', { autoAlpha: 0, duration: .03, ease: 'none' }, 5.64)
      .to(golden, { ...at('half'), duration: 1.5 }, 5.65)
      .to(charcoal, { ...at('half'), duration: 1.5 }, 5.65)
      .to($('.bun-shadow', charcoal), { opacity: 0, duration: .5 }, 6.5)
      .fromTo($('.bun-body', charcoal), { clipPath: 'inset(-60% -10% -10% -10%)' }, { clipPath: 'inset(-60% -10% -10% 50%)', duration: 1, ease: 'power2.inOut' }, 6.4)
      .fromTo(answer, HIDDEN, { yPercent: 0, duration: .6, ease: 'power3.out' }, 6.6)
      .fromTo('.pair-copy', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .6 }, 6.9)
      .to({}, { duration: 1 }, 7.5);
  };
  buildScene();

  /* Headings slide up as they come into view */
  ['.menu', '.bulk', '.way', '.find'].forEach(s => {
    gsap.from($$('.h2 .line-in', $(s)), {
      ...HIDDEN, duration: .95, stagger: .1, ease: 'power3.out',
      scrollTrigger: { trigger: $('.h2', $(s)), start: 'top 86%' }
    });
  });

  /* Menu: every item drops in and settles */
  $$('.item').forEach(item => {
    item.classList.add('wait');
    ScrollTrigger.create({
      trigger: $('.item-art', item), start: 'top 72%', once: true,
      onEnter: () => { item.classList.remove('wait'); item.classList.add('in'); }
    });
  });

  /* Review: the words darken as they are read */
  const quote = $('.said-quote p');
  const words = quote.textContent.trim().split(/\s+/).map(word => Object.assign(document.createElement('span'), { textContent: word }));
  quote.replaceChildren(...words.flatMap((word, i) => i ? [' ', word] : [word]));
  gsap.from(words, { opacity: .18, stagger: .5, ease: 'none', scrollTrigger: { trigger: quote, start: 'top 82%', end: 'bottom 58%', scrub: true } });

  /* Story: the line fills and each step lights up as it is reached */
  gsap.from('.way-fill', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '.way-line', start: 'top 72%', end: 'bottom 62%', scrub: true } });
  $$('.way-step').forEach(step => gsap.from(step, {
    opacity: .22, ease: 'none', scrollTrigger: { trigger: step, start: 'top 80%', end: 'top 58%', scrub: true }
  }));
  gsap.fromTo('.way-frame img', { scale: 1.16, yPercent: -4 }, { scale: 1.04, yPercent: 2, ease: 'none', scrollTrigger: { trigger: '.way-frame', start: 'top bottom', end: 'bottom top', scrub: true } });

  gsap.fromTo('.find-view img', { scale: 1.14 }, { scale: 1, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: { trigger: '.find-view', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  gsap.from('.ch', { yPercent: 110, duration: .9, stagger: .05, ease: 'power3.out', scrollTrigger: { trigger: '.foot-word', start: 'top 92%' } });
  gsap.from('.foot-bun', { y: () => -innerHeight * .5, opacity: 0, duration: 1.1, delay: .35, ease: 'bounce.out', scrollTrigger: { trigger: '.foot-word', start: 'top 92%' } });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
