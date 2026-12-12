(function () {
  'use strict';

  // Непроявленные буквы читаются серым, последние — чёрным.
  var GRAY = 0.25;
  var WHITE = 1;

  var SPACE = /^[ \t\n]+$/;
  var SPLIT = /([ \t\n]+)/;

  function clamp01(value) {
    return Math.min(Math.max(value, 0), 1);
  }

  /* Каждая буква — отдельный inline-элемент, чтобы проявлять их
     по одной во время прокрутки. Пробелы остаются обычным текстом,
     чтобы переносы строк работали как в исходном абзаце. */
  function splitLetters(element) {
    var walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var node;

    while ((node = walker.nextNode())) {
      nodes.push(node);
    }

    nodes.forEach(function (textNode) {
      var parts = textNode.nodeValue.split(SPLIT);
      var fragment = document.createDocumentFragment();

      parts.forEach(function (part) {
        if (!part) return;

        if (SPACE.test(part)) {
          fragment.appendChild(document.createTextNode(part));
          return;
        }

        Array.from(part).forEach(function (letter) {
          var span = document.createElement('span');
          span.className = 'letter';
          span.textContent = letter;
          fragment.appendChild(span);
        });
      });

      if (textNode.parentNode) {
        textNode.parentNode.replaceChild(fragment, textNode);
      }
    });
  }

  function setup(element) {
    splitLetters(element);

    var letters = Array.prototype.slice.call(element.querySelectorAll('.letter'));
    var root = element.closest('[data-reveal-root]') || element.parentElement || element;
    var queued = false;

    /* Прогресс 0 — блок дошёл до верха окна и текст закрепился,
       1 — низ блока дошёл до низа окна, то есть начался footer. */
    function update() {
      var rect = root.getBoundingClientRect();
      var range = rect.height - window.innerHeight;
      var progress;

      if (range > 0) {
        progress = clamp01(-rect.top / range);
      } else {
        progress = clamp01((window.innerHeight - rect.top) / (rect.height || 1));
      }

      var step = 1 / Math.max(letters.length, 1);

      for (var i = 0; i < letters.length; i++) {
        var local = clamp01((progress - i * step) / step);
        letters[i].style.opacity = (GRAY + (WHITE - GRAY) * local).toFixed(3);
      }
    }

    function schedule() {
      if (queued) return;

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
  }

  function start() {
    var targets = document.querySelectorAll('[data-reveal]');

    Array.prototype.forEach.call(targets, setup);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
