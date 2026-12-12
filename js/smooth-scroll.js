(function () {
  'use strict';

  var settings = {
    // Пружина с критическим затуханием: omega задаёт скорость прокрутки.
    // Больше — быстрее, меньше — плавнее. 26 ≈ 0.35 c на 800 px.
    omega: 26,
    // Множитель скорости колеса: 40% меньше пути на деление.
    wheelSpeed: 0.6,
    // Ниже этого расстояния (px) прокрутка заканчивается.
    threshold: 0.4,
  };

  var root = document.documentElement;
  var body = document.body;
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  var target = window.scrollY;
  var current = window.scrollY;
  var velocity = 0;
  var animating = false;
  var lastTime = 0;
  var tween = null;

  function maxScroll() {
    return Math.max(root.scrollHeight - window.innerHeight, 0);
  }

  function clamp(value) {
    return Math.min(Math.max(value, 0), maxScroll());
  }

  function isLocked() {
    return root.classList.contains('no-scroll') || body.classList.contains('no-scroll');
  }

  function canSmooth() {
    return !motionQuery.matches;
  }

  function hasScrollableParent(node) {
    var parent = node && node.parentElement;

    while (parent && parent !== root && parent !== body) {
      var overflow = window.getComputedStyle(parent).overflowY;

      if ((overflow === 'auto' || overflow === 'scroll') &&
          parent.scrollHeight > parent.clientHeight + 1) {
        return true;
      }

      parent = parent.parentElement;
    }

    return false;
  }

  function normalizeDelta(event) {
    var delta = event.deltaY;

    if (event.deltaMode === 1) return delta * 16;
    if (event.deltaMode === 2) return delta * window.innerHeight;

    return delta;
  }

  function isTextEntry(node) {
    if (!node || !node.closest) return false;

    return !!node.closest('input, textarea, select, [contenteditable="true"]');
  }

  function isActivatable(node) {
    if (!node || !node.closest) return false;

    return !!node.closest('button, a, summary, [role="button"]');
  }

  function stop() {
    animating = false;
    velocity = 0;
    tween = null;
    current = window.scrollY;
    target = current;
  }

  function start() {
    if (animating) return;
    if (Math.abs(target - current) < 0.5) return;

    animating = true;
    lastTime = window.performance ? performance.now() : Date.now();

    window.requestAnimationFrame(tick);
  }

  function tick(now) {
    if (!animating) return;

    var elapsed = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (tween) {
      // Переход по ссылке: ровная анимация с плавным началом и концом.
      tween.elapsed += elapsed;

      var t = Math.min(tween.elapsed / tween.duration, 1);
      var eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      current = tween.from + (tween.to - tween.from) * eased;
      velocity = 0;

      if (t >= 1) {
        current = tween.to;
        tween = null;
        animating = false;
      }
    } else {
      // Точное решение для критически задемпфированной пружины:
      // плавный старт без рывка и мягкая остановка.
      var displacement = current - target;
      var decay = Math.exp(-settings.omega * elapsed);
      var step = (velocity + settings.omega * displacement) * elapsed;

      current = target + (displacement + step) * decay;
      velocity = (velocity - settings.omega * step) * decay;

      var limited = clamp(current);

      if (limited !== current) {
        current = limited;
        velocity = 0;
      }

      if (Math.abs(target - current) < settings.threshold && Math.abs(velocity) < 8) {
        current = target;
        velocity = 0;
        animating = false;
      }
    }

    window.scrollTo(0, current);

    if (animating) window.requestAnimationFrame(tick);
  }

  function animateTo(position, hash) {
    stop();

    target = clamp(position);
    current = window.scrollY;

    if (hash && window.history && typeof window.history.pushState === 'function') {
      try {
        window.history.pushState(null, '', hash);
      } catch (error) {
        // На file:// и в некоторых режимах браузера история недоступна.
      }
    }

    var distance = Math.abs(target - current);

    if (distance < 0.5) return;

    tween = {
      from: current,
      to: target,
      elapsed: 0,
      // Дальняя цель — длиннее прокрутка, но в разумных пределах.
      duration: Math.min(Math.max(0.45 + distance / 3200, 0.45), 1.1),
    };

    start();
  }

  window.addEventListener('wheel', function (event) {
    if (!canSmooth() || isLocked()) return;
    if (event.ctrlKey || event.metaKey) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (hasScrollableParent(event.target)) return;

    var delta = normalizeDelta(event) * settings.wheelSpeed;

    if (!delta) return;

    event.preventDefault();

    // Пружина перехватывает управление у анимации перехода по ссылке.
    if (tween) {
      tween = null;
      animating = false;
    }

    if (!animating) {
      current = window.scrollY;
      target = current;
    }

    target = clamp(target + delta);
    start();
  }, { passive: false });

  window.addEventListener('scroll', function () {
    if (animating) return;

    current = window.scrollY;
    target = current;
  }, { passive: true });

  window.addEventListener('touchstart', stop, { passive: true });

  window.addEventListener('keydown', function (event) {
    if (!canSmooth() || isLocked()) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    var key = event.key;
    var isSpace = key === ' ' || key === 'Spacebar';

    // Shift+стрелки — выделение текста, не прокрутка.
    if (event.shiftKey && !isSpace) return;
    if (isTextEntry(event.target)) return;
    if (isSpace && isActivatable(event.target)) return;

    if (key === 'Home') {
      event.preventDefault();
      animateTo(0, '');
      return;
    }

    if (key === 'End') {
      event.preventDefault();
      animateTo(maxScroll(), '');
      return;
    }

    var amount;

    if (key === 'ArrowDown') amount = 80;
    else if (key === 'ArrowUp') amount = -80;
    else if (key === 'PageDown') amount = window.innerHeight * 0.85;
    else if (key === 'PageUp') amount = -window.innerHeight * 0.85;
    else if (isSpace) amount = window.innerHeight * 0.85 * (event.shiftKey ? -1 : 1);

    if (!amount) return;

    event.preventDefault();

    // Повторные нажатия складываются с уже накопленной целью.
    if (tween) {
      tween = null;
      animating = false;
      current = window.scrollY;
      target = current;
    }

    if (!animating) {
      current = window.scrollY;
      target = current;
    }

    target = clamp(target + amount);
    start();
  });

  document.addEventListener('click', function (event) {
    if (!canSmooth() || isLocked()) return;
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    var link = event.target && event.target.closest
      ? event.target.closest('a[href^="#"]')
      : null;

    if (!link) return;

    var hash = link.getAttribute('href');

    if (!hash || hash === '#') return;

    var element;

    try {
      element = document.querySelector(hash);
    } catch (error) {
      return;
    }

    if (!element) return;

    event.preventDefault();

    animateTo(window.scrollY + element.getBoundingClientRect().top, hash);
  });

  if (canSmooth()) {
    // Своя анимация вместо браузерной, иначе прокрутка двоится.
    root.style.scrollBehavior = 'auto';
  }

  motionQuery.addEventListener('change', function (event) {
    if (event.matches) {
      stop();
      root.style.scrollBehavior = '';
      return;
    }

    root.style.scrollBehavior = 'auto';
  });
})();