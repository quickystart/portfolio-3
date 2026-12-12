(function () {
  'use strict';

  var ATTR = 'data-brackets-id';
  var ATTR_SELECTOR = '[' + ATTR + ']';
  var LEADING_LABEL = /^\s*data-brackets-id\s*=\s*(['"]?)\s*\d+\s*\1\s*/;
  var LABEL_ONLY = /^\s*$/;

  function stripAttributes(root) {
    var marked = root.querySelectorAll(ATTR_SELECTOR);
    for (var i = 0; i < marked.length; i++) {
      marked[i].removeAttribute(ATTR);
    }
  }

  function stripText(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var node;

    while ((node = walker.nextNode())) {
      if (node.nodeValue.indexOf(ATTR) !== -1) nodes.push(node);
    }

    for (var i = 0; i < nodes.length; i++) {
      var target = nodes[i];
      var value = target.nodeValue;
      var next = value.replace(LEADING_LABEL, '');

      if (next === value) continue;

      if (LABEL_ONLY.test(next)) {
        if (target.parentNode) target.parentNode.removeChild(target);
      } else {
        target.nodeValue = next;
      }
    }
  }

  function strip(root) {
    if (!root) return;
    stripAttributes(root);
    stripText(root);
  }

  var queued = false;

  function schedule() {
    if (queued) return;
    queued = true;

    window.requestAnimationFrame(function () {
      queued = false;
      strip(document.body);
    });
  }

  function start() {
    strip(document.body);

    if (typeof MutationObserver === 'function') {
      var observer = new MutationObserver(schedule);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();