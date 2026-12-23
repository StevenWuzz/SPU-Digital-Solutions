(() => {
  'use strict';

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const workflow = document.querySelector('[data-workflow]');
  const consolePanel = document.querySelector('[data-validation]');

  const capStage = document.querySelector('[data-capability-stage]');
  if (capStage) {
    const details = Array.from(document.querySelectorAll('[data-cap]'));
    const views = Array.from(capStage.querySelectorAll('[data-cap-view]'));
    const title = capStage.querySelector('[data-cap-title]');
    const ticks = Array.from(capStage.querySelectorAll('.cap-stage-progress i'));
    const controls = capStage.querySelector('.op-controls');
    const play = controls.querySelector('[data-op-play]');
    const replay = controls.querySelector('[data-op-replay]');
    let active = 0, phase = 0, timer = 0, visible = !('IntersectionObserver' in window), playing = !motion.matches;
    // The two arrows in every illustration connect input -> processing -> output.
    views.forEach(view => {
      view.querySelectorAll('.op-signal').forEach((edge, i) => { edge.dataset.transfer = i === 0 ? 'input' : 'output'; });
    });
    function setPhase(n) {
      phase = n;
      capStage.dataset.phase = String(n);
    }
    function sync() {
      if (timer) { clearInterval(timer); timer = 0; }
      const running = visible && playing && !motion.matches && !document.hidden;
      capStage.dataset.motion = motion.matches ? 'off' : 'on';
      capStage.classList.toggle('is-playing', running);
      controls.hidden = motion.matches;
      play.textContent = playing ? capStage.dataset.pause : capStage.dataset.play;
      if (running) timer = setInterval(() => setPhase((phase + 1) % 4), 2200);
    }
    function show(n) {
      if (n !== active) {
        active = n;
        capStage.dataset.active = String(n);
        views.forEach((v,i) => { v.hidden = i !== n; });
        ticks.forEach((v,i) => v.classList.toggle('active',i === n));
        title.textContent = views[n].dataset.caption;
      }
      setPhase(0);
      sync();
    }
    details.forEach((item,i) => item.addEventListener('toggle', () => {
      if (item.open) {
        details.forEach((other,j) => { if (j !== i) other.open = false; });
        show(i);
      }
    }));
    play.addEventListener('click', () => { playing = !playing; sync(); });
    replay.addEventListener('click', () => { setPhase(0); sync(); });
    motion.addEventListener('change', () => { playing = !motion.matches; sync(); });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        sync();
      }, { threshold: .12 }).observe(capStage);
    }
    const opened = details.findIndex(v => v.open);
    show(Math.max(0, opened));
  }

  if (workflow) {
    const switcher = workflow.querySelector('.scenario-switch');
    const tabs = Array.from(workflow.querySelectorAll('[data-scenario]'));
    const panels = Array.from(workflow.querySelectorAll('[data-panel]'));
    let activeIndex = -1;
    let panelObserver;
    function animatePanel(panel) {
      panelObserver?.disconnect();
      if (motion.matches) return;
      const visual = panel.querySelector('.case-visual');
      if (!visual || !('IntersectionObserver' in window)) {
        panel.classList.add('panel-animate');
        return;
      }
      // A long mobile case may never fit in the viewport. Observe its visual,
      // rather than waiting for a fraction of the entire use-case section.
      const observer = new IntersectionObserver(entries => {
        if (!motion.matches && !panel.hidden && entries.some(entry => entry.isIntersecting)) {
          panel.classList.add('panel-animate');
          observer.disconnect();
        }
      }, { threshold: .08 });
      panelObserver = observer;
      observer.observe(visual);
    }

    function selectScenario(index, animate) {
      if (index === activeIndex) return;
      activeIndex = index;
      tabs.forEach((tab, position) => {
        const selected = position === index;
        tab.tabIndex = selected ? 0 : -1;
        tab.setAttribute('aria-selected', String(selected));
        panels[position].hidden = !selected;
        panels[position].classList.remove('panel-animate');
      });
      if (animate) animatePanel(panels[index]);
    }

    switcher.setAttribute('role', 'tablist');
    switcher.setAttribute('aria-label', workflow.dataset.label);
    tabs.forEach((tab, index) => {
      const panel = panels[index];
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      tab.addEventListener('click', () => selectScenario(index, true));
    });
    switcher.addEventListener('keydown', event => {
      const last = tabs.length - 1;
      const targets = {
        ArrowLeft: activeIndex === 0 ? last : activeIndex - 1,
        ArrowRight: activeIndex === last ? 0 : activeIndex + 1,
        Home: 0,
        End: last,
      };
      const next = targets[event.key];
      if (next === undefined) return;
      event.preventDefault();
      selectScenario(next, true);
      tabs[next].focus();
    });

    selectScenario(0, true);
    workflow.classList.add('is-active');
    switcher.hidden = false;
    motion.addEventListener('change', () => {
      panelObserver?.disconnect();
      panels[activeIndex].classList.remove('panel-animate');
      if (!motion.matches) animatePanel(panels[activeIndex]);
    });
  }

  if (consolePanel) {
    const instrument = consolePanel.closest('[data-lab-instrument]');
    const phase = instrument?.querySelector('[data-lab-phase]');
    const phaseLabels = document.documentElement.lang === 'id' ? ['Siap','Selesai'] : ['Ready','Complete'];
    function setPhase(complete) {
      if (!instrument) return;
      instrument.dataset.labState = complete ? 'complete' : 'ready';
      if (phase) phase.textContent = phaseLabels[complete ? 1 : 0];
    }
    setPhase(false);
    const messages = consolePanel.dataset;
    const rows = Array.from(consolePanel.querySelectorAll('tbody tr')).map(row => ({
      element: row,
      amount: row.querySelector('[data-amount]').dataset.amount,
      reference: row.querySelector('th').textContent.trim(),
      result: row.querySelector('.sample-result'),
    }));
    const run = consolePanel.querySelector('.run-sample');
    const reset = consolePanel.querySelector('.reset-sample');
    const filters = Array.from(consolePanel.querySelectorAll('[data-filter]'));
    const issueFilter = filters.find(button => button.dataset.filter === 'issues');
    const validTotal = consolePanel.querySelector('[data-total="valid"]');
    const issueTotal = consolePanel.querySelector('[data-total="issues"]');
    const status = consolePanel.querySelector('.console-status');
    let issueCount = 0;

    function filterRows(showIssues) {
      filters.forEach(button => {
        const selected = (button.dataset.filter === 'issues') === showIssues;
        button.setAttribute('aria-pressed', String(selected));
      });
      rows.forEach(({ element }) => {
        element.hidden = showIssues && element.dataset.result !== 'issue';
      });
      if (showIssues && issueCount === 0) status.textContent = messages.empty;
    }

    run.addEventListener('click', () => {
      issueCount = 0;
      const seen = new Set();
      rows.forEach(({ element, amount, reference, result }) => {
        const validAmount = /^\d+$/.test(amount) && Number.isSafeInteger(Number(amount)) && Number(amount) > 0;
        const validation = amount === '' ? 'missing' : !validAmount ? 'positive' : seen.has(reference) ? 'duplicate' : 'valid';
        if (validation === 'valid') seen.add(reference);
        const isValid = validation === 'valid';
        if (!isValid) issueCount += 1;
        result.textContent = messages[validation];
        element.dataset.result = isValid ? 'valid' : 'issue';
      });
      const validCount = rows.length - issueCount;
      validTotal.textContent = validCount;
      issueTotal.textContent = issueCount;
      status.textContent = messages.summary.replace('{valid}', validCount).replace('{issues}', issueCount);
      reset.disabled = false;
      issueFilter.disabled = issueCount === 0;
      filterRows(false);
      consolePanel.classList.add('is-validated');
      setPhase(true);
    });
    reset.addEventListener('click', () => {
      rows.forEach(({ element, result }) => {
        delete element.dataset.result;
        result.textContent = messages.waiting;
      });
      issueCount = 0;
      validTotal.textContent = '—';
      issueTotal.textContent = '—';
      status.textContent = messages.ready;
      filterRows(false);
      run.focus();
      reset.disabled = true;
      issueFilter.disabled = true;
      consolePanel.classList.remove('is-validated');
      setPhase(false);
    });
    filters.forEach(button => {
      button.addEventListener('click', () => filterRows(button.dataset.filter === 'issues'));
    });

    consolePanel.querySelectorAll('.console-actions, .console-filters, .console-status')
      .forEach(element => { element.hidden = false; });
  }

  if ('IntersectionObserver' in window) {
    const entries = new IntersectionObserver(changes => {
      changes.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        if (!motion.matches) target.setAttribute('data-shown', '');
        entries.unobserve(target);
      });
    }, { threshold: .12 });
    document.querySelectorAll('[data-enter], .record-link, .delivery li, .contact-choice').forEach(element => entries.observe(element));

    const tracks = [
      { element: document.querySelector('[data-artwork]'), property: '--art-offset', from: -1, to: 1 },
      { element: document.querySelector('[data-delivery]'), property: '--delivery-progress', from: 0, to: 1 },
      { element: document.querySelector('[data-contact-art]'), property: '--contact-offset', from: -1, to: 1 },
      { element: document.querySelector('[data-delivery-art]'), property: '--art-progress', from: 0, to: 1 },
    ].filter(track => track.element);
    const visible = new Set();
    let frame = 0;

    function paintTracks() {
      frame = 0;
      if (motion.matches) return;
      visible.forEach(element => {
        const track = tracks.find(item => item.element === element);
        const rect = element.getBoundingClientRect();
        const distance = (window.innerHeight * .88 - rect.top) / (window.innerHeight * .63 + rect.height * .35);
        const progress = Math.min(1, Math.max(0, distance));
        element.style.setProperty(track.property, (track.from + (track.to - track.from) * progress).toFixed(3));
        if (element.hasAttribute('data-delivery-art')) {
          element.classList.add('is-tracking');
          element.querySelectorAll('[data-delivery-stage]').forEach((node,i) => node.classList.toggle('is-current', progress >= (81 + 334 * i) / 830));
        }
        if (element.hasAttribute('data-contact-art')) element.style.setProperty('--contact-progress',progress.toFixed(3));
      });
    }
    function scheduleTracks() {
      if (visible.size && !motion.matches && !frame) frame = requestAnimationFrame(paintTracks);
    }
    const trackObserver = new IntersectionObserver(changes => {
      changes.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
      });
      scheduleTracks();
    }, { rootMargin: '100px' });
    tracks.forEach(({ element }) => trackObserver.observe(element));
    window.addEventListener('scroll', scheduleTracks, { passive: true });
    window.addEventListener('resize', scheduleTracks, { passive: true });
    motion.addEventListener('change', () => {
      if (motion.matches) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        tracks.forEach(({ element, property }) => {
          element.style.removeProperty(property);
          element.style.removeProperty('--contact-progress');
          element.classList.remove('is-tracking');
          element.querySelectorAll('.is-current').forEach(node => node.classList.remove('is-current'));
        });
      } else scheduleTracks();
    });
  }
})();

