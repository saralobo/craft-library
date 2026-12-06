// Save button · Sara Lobo Library
// A click on any <button class="savebtn"> toggles aria-pressed; saving plays the fall (save.css). The pill measures its
// two words once, so it can grow to the longer one on a spring. From your own code: setSave(button, true | false).
// Pass true as a third argument to set it without the animation, for example when you restore a saved item as the
// page loads. If you change the words, call fitSave(button) so the pill measures them again.
(function () {
  function fitSave(btn) {
    var words = btn.querySelectorAll('.savebtn-word'), label = btn.querySelector('.savebtn-label');
    if (words.length < 2 || !label) return;
    // measured as laid out, so a scaled parent (a zoomed preview, a transform) doesn't stretch the pill
    var box = btn.getBoundingClientRect(), k = box.width ? btn.offsetWidth / box.width : 1;
    var w0 = words[0].getBoundingClientRect().width * k, w1 = words[1].getBoundingClientRect().width * k;
    if (!w0 || !w1) return;                              // not on screen yet: call fitSave again once it is
    label.style.setProperty('--save-w0', Math.ceil(w0) + 'px');
    label.style.setProperty('--save-w1', Math.ceil(w1) + 'px');
  }

  function setSave(btn, on, quiet) {
    btn.classList.remove('is-saving');
    clearTimeout(btn.saveTimer);
    if (quiet) {
      // no transition either: the pill and the word are simply where they belong
      btn.querySelectorAll('.savebtn-label, .savebtn-track, .savebtn-ribbon, .savebtn-line, .savebtn-word').forEach(function (n) { n.style.transition = 'none'; });
      btn.setAttribute('aria-pressed', String(on));
      void btn.offsetWidth;
      btn.querySelectorAll('.savebtn-label, .savebtn-track, .savebtn-ribbon, .savebtn-line, .savebtn-word').forEach(function (n) { n.style.transition = ''; });
      return;
    }
    if (on) {
      void btn.offsetWidth;                              // lets the same animation play again
      btn.classList.add('is-saving');                    // before the state, so the outline's delay applies
      btn.saveTimer = setTimeout(function () { btn.classList.remove('is-saving'); }, 900);
    }
    btn.setAttribute('aria-pressed', String(on));
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('button.savebtn');
    if (btn) setSave(btn, btn.getAttribute('aria-pressed') !== 'true');
  });
  window.setSave = setSave;
  window.fitSave = fitSave;
})();
