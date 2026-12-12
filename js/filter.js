(function () {
  'use strict';

  function init() {
    var filterBtn = document.getElementById('filter-btn');
    var filterMenu = document.getElementById('filter-menu');
    var sequenceItems = document.querySelectorAll('.ids__sequence-item');
    var isOpen = false;

    if (!filterBtn || !filterMenu) return;

    var allCheckbox = filterMenu.querySelector('#filter-all');
    var specificCheckboxes = Array.prototype.slice.call(
      filterMenu.querySelectorAll('input[type="checkbox"]:not(#filter-all)')
    );

    function openMenu() {
      isOpen = true;
      filterBtn.setAttribute('aria-expanded', 'true');
      filterMenu.hidden = false;
      document.addEventListener('click', onDocClick);
    }

    function closeMenu() {
      isOpen = false;
      filterBtn.setAttribute('aria-expanded', 'false');
      filterMenu.hidden = true;
      document.removeEventListener('click', onDocClick);
    }

    function toggleMenu() {
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    }

    function onDocClick(e) {
      if (!filterBtn.contains(e.target) && !filterMenu.contains(e.target)) {
        closeMenu();
      }
    }

    function getSelectedSpecific() {
      return specificCheckboxes.filter(function (cb) {
        return cb.checked;
      });
    }

    function applyFilter() {
      var showAll = allCheckbox.checked;
      var selectedValues = getSelectedSpecific().map(function (cb) {
        return cb.value;
      });

      sequenceItems.forEach(function (item) {
        var category = item.getAttribute('data-category');
        var show = showAll || selectedValues.indexOf(category) !== -1;
        item.style.display = show ? '' : 'none';
        item.setAttribute('aria-hidden', show ? 'false' : 'true');
      });
    }

    function syncState(changed) {
      if (changed === allCheckbox) {
        if (allCheckbox.checked) {
          specificCheckboxes.forEach(function (cb) {
            cb.checked = false;
          });
        } else if (getSelectedSpecific().length === 0) {
          allCheckbox.checked = true;
        }
      } else {
        var selected = getSelectedSpecific();
        if (selected.length === 0 || selected.length === specificCheckboxes.length) {
          allCheckbox.checked = true;
          specificCheckboxes.forEach(function (cb) {
            cb.checked = false;
          });
        } else {
          allCheckbox.checked = false;
        }
      }
      applyFilter();
    }

    filterBtn.addEventListener('click', toggleMenu);

    filterMenu.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        syncState(cb);
      });
    });

    filterBtn.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) {
        closeMenu();
        filterBtn.focus();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Tab' && isOpen) {
        var focusable = filterMenu.querySelectorAll('input[type="checkbox"]');
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    allCheckbox.checked = true;
    specificCheckboxes.forEach(function (cb) {
      cb.checked = false;
    });
    applyFilter();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();