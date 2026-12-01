/* ==========================================================
   FactCheck.Health – basic JavaScript
   ----------------------------------------------------------
   Every feature below is small and separate. The website still
   works without JavaScript; this file only improves the
   experience (menus, search, forms and accessibility tools).
   Loaded on every page with:  <script src="script.js" defer>
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Small helpers ---------- */
  function $(selector, context) {
    return (context || document).querySelector(selector);
  }

  function $$(selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  }

  var prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* ---------- 1. Mobile menu (☰ button) ----------
     The CSS checkbox opens the menu; this code keeps the
     accessibility attributes in sync and adds keyboard support. */
  function initMenu() {
    var toggle = $('#menu-toggle');
    var button = $('.menu-btn');
    if (!toggle || !button) { return; }

    function sync() {
      button.setAttribute('aria-expanded', toggle.checked ? 'true' : 'false');
      button.setAttribute('aria-label', toggle.checked ? 'Close menu' : 'Open menu');
    }

    toggle.addEventListener('change', sync);

    // Enter or Space opens/closes the menu
    button.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggle.checked = !toggle.checked;
        sync();
      }
    });

    // Escape closes the menu
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.checked) {
        toggle.checked = false;
        sync();
        button.focus();
      }
    });

    sync();
  }


  /* ---------- 2. "Home" dropdown ----------
     The menu itself is CSS (hover / focus). This adds
     aria-expanded and lets Escape close it. */
  function initDropdown() {
    var item = $('.has-dropdown');
    if (!item) { return; }
    var link = $('a', item);

    function setOpen(isOpen) {
      link.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) { item.classList.remove('is-closed'); }
    }

    item.addEventListener('mouseenter', function () { setOpen(true); });
    item.addEventListener('mouseleave', function () { setOpen(false); });
    item.addEventListener('focusin', function () { setOpen(true); });
    item.addEventListener('focusout', function (event) {
      if (!item.contains(event.relatedTarget)) { setOpen(false); }
    });
    item.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        item.classList.add('is-closed');
        link.setAttribute('aria-expanded', 'false');
        link.focus();
      }
    });

    setOpen(false);
  }


  /* ---------- 3. Text size buttons (A  A+  A++) ----------
     Remembers the choice in localStorage. */
  function initTextSize() {
    var root = document.documentElement;
    var buttons = $$('.a11y-tools [data-size]');
    if (!buttons.length) { return; }

    function apply(size) {
      root.classList.remove('text-lg', 'text-xl');
      if (size === 'lg') { root.classList.add('text-lg'); }
      if (size === 'xl') { root.classList.add('text-xl'); }
      buttons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-size') === size ? 'true' : 'false');
      });
      try { localStorage.setItem('fch-text-size', size); } catch (e) { /* storage blocked: ignore */ }
    }

    var saved = 'md';
    try { saved = localStorage.getItem('fch-text-size') || 'md'; } catch (e) { /* ignore */ }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () { apply(btn.getAttribute('data-size')); });
    });
    apply(saved);
  }


  /* ---------- 4. Back-to-top button ---------- */
  function initBackToTop() {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'back-to-top';
    button.setAttribute('aria-label', 'Back to top');
    button.innerHTML = '&uarr;';
    document.body.appendChild(button);

    window.addEventListener('scroll', function () {
      button.classList.toggle('is-visible', window.scrollY > 500);
    }, { passive: true });

    button.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      var skip = $('.skip-link');
      if (skip) { skip.focus(); skip.blur(); }
    });
  }


  /* ---------- 5. Health glossary live filter ---------- */
  function initGlossary() {
    var input = $('#term-filter');
    var page = $('.page--glossary');
    if (!input || !page) { return; }

    var items = $$('.term-group li');
    var groups = $$('.term-group');
    var sections = $$('.letter-section');
    var output = $('#term-count');

    function run() {
      var query = input.value.trim().toLowerCase();
      var shown = 0;

      page.classList.toggle('is-filtering', query.length > 0);

      items.forEach(function (li) {
        var match = !query || li.textContent.toLowerCase().indexOf(query) !== -1;
        li.hidden = !match;
        if (match) { shown += 1; }
      });
      groups.forEach(function (group) {
        group.hidden = query.length > 0 && !$('li:not([hidden])', group);
      });
      sections.forEach(function (section) {
        section.classList.toggle('no-match', query.length > 0 && !$('li:not([hidden])', section));
      });

      output.textContent = query ? shown + (shown === 1 ? ' term found' : ' terms found') : '';
    }

    input.addEventListener('input', run);
    input.form.addEventListener('submit', function (event) { event.preventDefault(); });
  }


  /* ---------- 6. Search results page ----------
     Reads ?q=... from the address, filters the result cards,
     updates the count and lets the visitor sort them. */
  function initSearchResults() {
    var list = $('#result-list');
    if (!list) { return; }

    var params = new URLSearchParams(window.location.search);
    var query = (params.get('q') || '').trim();
    var input = $('#q');
    var cards = $$('.result-card', list);
    var count = $('#results-count');
    var none = $('#no-results');
    var terms = query.toLowerCase().split(/\s+/).filter(Boolean);

    if (input) { input.value = query; }
    if (query) {
      $('#query-text').textContent = query;
      $('#query-wrap').hidden = false;
    }

    function matches(card) {
      if (!terms.length) { return true; }
      var haystack = (card.getAttribute('data-keywords') + ' ' + card.textContent).toLowerCase();
      return terms.every(function (term) { return haystack.indexOf(term) !== -1; });
    }

    function render() {
      var shown = 0;
      cards.forEach(function (card) {
        var ok = matches(card);
        card.hidden = !ok;
        if (ok) { shown += 1; }
      });
      count.textContent = shown + (shown === 1 ? ' result found' : ' results found');
      none.hidden = shown !== 0;
    }

    var sort = $('#sort');
    if (sort) {
      sort.addEventListener('change', function () {
        var mode = sort.value;
        var sorted = cards.slice().sort(function (a, b) {
          if (mode === 'newest') {
            return b.getAttribute('data-date').localeCompare(a.getAttribute('data-date'));
          }
          if (mode === 'myths' || mode === 'facts') {
            var wanted = mode === 'myths' ? 'myth' : 'fact';
            return (b.getAttribute('data-type') === wanted) - (a.getAttribute('data-type') === wanted);
          }
          return Number(a.getAttribute('data-order')) - Number(b.getAttribute('data-order'));
        });
        sorted.forEach(function (card) { list.appendChild(card); });
      });
    }

    render();
  }


  /* ---------- 7. Forms: friendly validation + confirmation ----------
     Works on every <form data-success="...">.
     If the form's action is a real address (e.g. Formspree) the browser
     sends it normally; otherwise a confirmation message is shown. */
  function initForms() {
    $$('form[data-success]').forEach(function (form) {
      var fields = $$('input[required], textarea[required]', form);
      var errors = new Map();

      function message(field) {
        if (field.validity.valueMissing) { return 'Please fill in this field.'; }
        if (field.validity.typeMismatch) {
          return field.type === 'email'
            ? 'Please enter a valid email address.'
            : 'Please enter a valid web address that starts with https://';
        }
        return 'Please check this field.';
      }

      function show(field, text) {
        var holder = field.closest('.field') || field;
        var error = errors.get(field);
        if (!error) {
          error = document.createElement('p');
          error.className = 'field-error';
          error.id = (field.id || 'field') + '-error';
          error.setAttribute('role', 'alert');
          holder.insertAdjacentElement('afterend', error);
          errors.set(field, error);
          field.setAttribute('aria-describedby', error.id);
        }
        error.textContent = text;
        error.hidden = !text;
        field.setAttribute('aria-invalid', text ? 'true' : 'false');
      }

      fields.forEach(function (field) {
        field.addEventListener('blur', function () {
          show(field, field.checkValidity() ? '' : message(field));
        });
        field.addEventListener('input', function () {
          if (field.checkValidity()) { show(field, ''); }
        });
      });

      form.addEventListener('submit', function (event) {
        var firstBad = null;
        fields.forEach(function (field) {
          if (!field.checkValidity()) {
            show(field, message(field));
            firstBad = firstBad || field;
          }
        });
        if (firstBad) {
          event.preventDefault();
          firstBad.focus();
          return;
        }

        var action = form.getAttribute('action');
        if (action && action !== '#') { return; }   // real endpoint: let the browser send it

        event.preventDefault();
        var success = form.nextElementSibling;
        if (success && success.classList.contains('form-success')) {
          success.textContent = form.getAttribute('data-success');
          success.hidden = false;
          form.hidden = true;
          success.focus();
        }
      });
    });
  }


  /* ---------- Start everything when the page is ready ---------- */
  function init() {
    initMenu();
    initDropdown();
    initTextSize();
    initBackToTop();
    initGlossary();
    initSearchResults();
    initForms();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
