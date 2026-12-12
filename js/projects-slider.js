(function () {
  'use strict';

  var projects = document.getElementById('projects');
  if (!projects) return;

  var sequence = projects.querySelector('.ids__sequence');
  if (!sequence) return;

  var cards = Array.prototype.filter.call(sequence.children, function (item) {
    return item.classList.contains('ids__sequence-item');
  });
  if (!cards.length) return;

  var desktop = window.matchMedia('(width >= 768px)');

  /* Длительность автоматической анимации перелистывания.
     Должна совпадать с transition в css/create.css. */
  var ANIMATION_MS = 800;

  var ticking = false;
  var animating = false;
  var currentIndex = -1;
  var timer = null;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  /* Высота секции: по одному экрану прокрутки на каждую карточку
     плюс один экран самой закреплённой сцены. */
  function setHeight() {
    projects.style.setProperty('--projects-height', (cards.length + 1) * 100 + 'vh');
  }

  function applyTransforms(index, animate) {
    cards.forEach(function (card, i) {
      if (!animate) card.style.transition = 'none';
      card.style.transform = 'translate3d(0, ' + (i <= index ? 0 : 100) + '%, 0)';
      card.style.zIndex = String(i + 1);
    });

    if (!animate) {
      /* Даём браузеру применить состояние без анимации,
         затем возвращаем плавный transition из CSS. */
      void sequence.offsetWidth;
      cards.forEach(function (card) {
        card.style.transition = '';
      });
    }
  }

  function desiredIndex() {
    var range = projects.offsetHeight - window.innerHeight;
    if (range <= 0) return clamp(currentIndex, 0, cards.length - 1);

    var rect = projects.getBoundingClientRect();
    var progress = clamp(-rect.top / range, 0, 1);

    return clamp(Math.floor(progress * cards.length), 0, cards.length - 1);
  }

  function goTo(index, animate) {
    currentIndex = index;
    applyTransforms(index, animate);

    if (!animate) return;

    animating = true;
    window.clearTimeout(timer);

    timer = window.setTimeout(function () {
      animating = false;
      update();
    }, ANIMATION_MS + 60);
  }

  function reset() {
    window.clearTimeout(timer);
    animating = false;
    currentIndex = -1;
    projects.style.removeProperty('--projects-height');
    cards.forEach(function (card) {
      card.style.transition = '';
      card.style.transform = '';
      card.style.zIndex = '';
    });
  }

  function update() {
    ticking = false;

    if (!desktop.matches) {
      reset();
      return;
    }

    setHeight();

    var target = desiredIndex();

    /* Пока идёт автоматическая анимация, новые движения колесика
       не меняют её направление и не прерывают переход. */
    if (animating) return;

    if (currentIndex < 0) {
      goTo(target, false);
    } else if (target !== currentIndex) {
      goTo(target, true);
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }

  function onModeChange() {
    update();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  if (desktop.addEventListener) {
    desktop.addEventListener('change', onModeChange);
  } else if (desktop.addListener) {
    desktop.addListener(onModeChange);
  }

  onModeChange();
})();
