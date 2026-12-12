(function () {
  'use strict';

  var section = document.getElementById('create');
  if (!section) return;

  var categories = [
    {
      name: 'Фирменный стиль',
      image: 'images/gallery/moc_bunner.webp',
      href: 'motherofcuts.html',
      title: 'АгроМир',
      text: 'Личный бренд барбера для молодой аудитории, объединяющий винтаж, гранж и дерзкую эстетику. Задача заключалась в том, чтобы передать характер мастера через персонажа и создать цельную визуальную систему.'
    },
    {
      name: 'Упаковка',
      image: 'images/gallery/jar_bunner_2.4.webp',
      href: 'jarofoil_up.html',
      title: 'Дизайн этикетки',
      text: 'Этикетка для линейки варений и сиропов: шрифтовый знак, тиснение фольгой и палитра, которая держится на полке.'
    },
    {
      name: 'Логотипы',
      image: 'images/gallery/agromir_new_button_image.webp',
      href: 'newtech_up.html',
      title: 'Ребрендинг провайдера',
      text: 'Знак подключения, цианово-чёрная палитра и модульные паттерны для технологичного бренда.'
    },
    {
      name: 'Маскоты',
      image: 'images/gallery/moc.webp',
      href: 'agromir_up.html',
      title: 'Айдентика холдинга',
      text: 'Знак в форме теплицы, лигатура А и М, циан и чёрное без стереотипов агросферы.'
    },
    {
      name: 'Интерфейсы',
      image: 'images/gallery/better_ui_button.webp',
      href: 'better_ui.html',
      title: 'Улучшенный интерфейс',
      text: 'Перепроектирование госсервиса: акценты на кнопках, иерархия действий и плавные градиенты.'
    }
  ];

  var btns = Array.from(section.querySelectorAll('.create__btn'));
  var imgCurrent = section.querySelector('.create__img--current');
  var imgNext = section.querySelector('.create__img--next');
  var view = section.querySelector('.create__view');
  var head = section.querySelector('.create__head');
  var desc = section.querySelector('.create__desc');
  var more = section.querySelector('.create__more');

  var current = 0;
  var isTransitioning = false;
  var pendingIndex = -1;

  function completeTransition() {
    isTransitioning = false;
    view.classList.remove('is-transitioning');

    if (pendingIndex !== -1) {
      var next = pendingIndex;
      pendingIndex = -1;
      setCategory(next);
    }
  }

  function doTransition(index) {
    if (index === current) {
      completeTransition();
      return;
    }

    current = index;
    var cat = categories[index];

    btns.forEach(function (btn, i) {
      btn.classList.toggle('create__btn--active', i === index);
    });

    imgNext.src = cat.image;
    imgNext.alt = cat.name;

    head.textContent = cat.title;
    desc.textContent = cat.text;
    more.href = cat.href;

    view.classList.add('is-transitioning');

    setTimeout(function () {
      imgCurrent.src = cat.image;
      imgCurrent.alt = cat.name;
      imgNext.src = '';
      imgNext.alt = '';
      completeTransition();
    }, 650);
  }

  function setCategory(index) {
    if (index === current) {
      return;
    }

    if (isTransitioning) {
      pendingIndex = index;
      return;
    }

    isTransitioning = true;
    doTransition(index);
  }

  function clamp01(value) {
    return Math.min(Math.max(value, 0), 1);
  }

  var queued = false;

  function update() {
    var rect = section.getBoundingClientRect();
    var range = rect.height - window.innerHeight;
    var progress = range > 0 ? clamp01(-rect.top / range) : 0;
    var index = Math.min(Math.floor(progress * categories.length), categories.length - 1);

    setCategory(index);
  }

  function schedule() {
    if (queued) {
      return;
    }

    queued = true;

    window.requestAnimationFrame(function () {
      queued = false;
      update();
    });
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);

  update();
})();