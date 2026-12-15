/* ==========================================================================
   sections.js — behaviour for the About → Contact sections
   - "Copy" buttons (dependencies JSON, email address)
   - "Open an issue" composer: builds a mailto: link, never claims to send
   Safe to load anywhere: every lookup is null-checked.
   ========================================================================== */
(function () {
  'use strict';

  var EMAIL = 'jmockevicius12@hotmail.com';
  var COPIED_MS = 1500;

  // One shared, visually hidden live region so copy results are announced.
  var live = null;
  if (document.body) {
    live = document.createElement('p');
    live.className = 's-sr';
    live.setAttribute('aria-live', 'polite');
    document.body.appendChild(live);
  }

  function announce(message) {
    if (!live) return;
    live.textContent = '';
    // Small delay so repeated identical messages are still read out.
    setTimeout(function () { live.textContent = message; }, 50);
  }

  // Select an element's text so the visitor can copy it by hand.
  function selectContents(el) {
    try {
      var range = document.createRange();
      range.selectNodeContents(el);
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    } catch (err) {
      /* selection not available: nothing else to do */
    }
  }

  /* ---------- Copy buttons ---------- */
  // <button data-copy-target="element-id"> copies that element's text.
  var copyButtons = document.querySelectorAll('[data-copy-target]');

  Array.prototype.forEach.call(copyButtons, function (button) {
    var label = button.querySelector('.s-copy-text') || button;
    var original = label.textContent;
    var timer = null;

    function showLabel(text, done) {
      label.textContent = text;
      button.classList.toggle('is-done', !!done);
      clearTimeout(timer);
      timer = setTimeout(function () {
        label.textContent = original;
        button.classList.remove('is-done');
      }, COPIED_MS);
    }

    button.addEventListener('click', async function () {
      var target = document.getElementById(button.getAttribute('data-copy-target'));
      if (!target) return;
      var text = target.textContent.trim();

      try {
        // Throws if the Clipboard API is missing or blocked (e.g. sandboxed iframe).
        await navigator.clipboard.writeText(text);
        showLabel('Copied', true);
        announce('Copied to clipboard');
      } catch (err) {
        selectContents(target);
        showLabel('Selected', false);
        announce('Could not copy automatically. The text is selected so you can copy it.');
      }
    });
  });

  /* ---------- Open an issue composer ---------- */
  var form = document.getElementById('issue-form');

  if (form) {
    var titleInput = document.getElementById('issue-title');
    var bodyInput = document.getElementById('issue-body');
    var labelSelect = document.getElementById('issue-label');
    var status = document.getElementById('issue-status');

    var setStatus = function (message) {
      if (status) status.textContent = message;
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var title = titleInput ? titleInput.value.trim() : '';
      var body = bodyInput ? bodyInput.value.trim() : '';
      var label = labelSelect ? labelSelect.value : 'question';

      if (!title) {
        setStatus('Add a title first, so I know what the issue is about.');
        if (titleInput) titleInput.focus();
        return;
      }

      var subject = '[' + label + '] ' + title;
      var href = 'mailto:' + EMAIL +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);

      // Honest status: we only hand off to the mail app, nothing is sent here.
      setStatus('Opening your email app… If nothing happens, email ' + EMAIL);

      try {
        window.location.href = href;
      } catch (err) {
        /* navigation blocked (e.g. sandboxed preview): the status line has the address */
      }
    });
  }
})();
