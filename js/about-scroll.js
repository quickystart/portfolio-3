(function () {
  'use strict';

  var about = document.getElementById('about');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.about__image-btn'));
  if (!about || !buttons.length) return;

  var ticking = false;

  var prepared = buttons.map(function (button) {
    return {
      button: button,
      base: button.querySelector('.about__image-base'),
      white: button.querySelector('.about__image-white')
    };
  });

  function update() {
    ticking = false;

    /* Пока кнопки закреплены, проходит ровно одна высота экрана.
       Делим её на четыре части: до блока — все обычные, дальше
       по очереди включаем identic, poligraphy и interfaces. */
    var range = about.offsetHeight - window.innerHeight;
    if (range <= 0) range = 1;

    var progress = -about.getBoundingClientRect().top / range;
    var count = progress < 0.25 ? 0
      : progress < 0.5 ? 1
      : progress < 0.75 ? 2
      : 3;

    if (progress < 0) count = 0;

    prepared.forEach(function (item, index) {
      var active = index < count;

      item.button.classList.toggle('is-active', active);

      /* Картинками управляет только прокрутка: inline-стиль не даёт
         наведению или фокусу изменить состояние. */
      if (item.base) item.base.style.opacity = active ? '0' : '';
      if (item.white) item.white.style.opacity = active ? '1' : '';
    });
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  update();
})();
