/*
  Space / Cosmos Portfolio — interactions (simplified)
  - Roles typing effect
  - Scroll reveal + active nav
  - Contact form validation + Formspree submit
*/

(() => {
  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Loader */
  const loader = document.getElementById('loader');
  window.addEventListener('load', () => {
    if (!loader) return;
    loader.classList.add('is-hidden');
    window.setTimeout(() => loader.remove(), 900);
  });

  /* Typing roles */
  const roles = ['Mobile Developer', 'Web Developer', 'Desktop Developer', 'UI/UX Designer'];
  const roleEl = document.getElementById('role-typed');
  if (roleEl && !prefersReducedMotion) {
    let roleI = 0;
    let charI = 0;
    let isDeleting = false;

    const typeSpeed = 90;
    const deleteSpeed = 50;
    const pauseEnd = 1600;
    const pauseStart = 400;

    function typeRole() {
      const current = roles[roleI];
      if (isDeleting) {
        roleEl.textContent = current.substring(0, charI);
        charI--;
        if (charI < 0) {
          isDeleting = false;
          roleI = (roleI + 1) % roles.length;
          setTimeout(typeRole, pauseStart);
          return;
        }
        setTimeout(typeRole, deleteSpeed);
      } else {
        roleEl.textContent = current.substring(0, charI + 1);
        charI++;
        if (charI === current.length) {
          isDeleting = true;
          setTimeout(typeRole, pauseEnd);
          return;
        }
        setTimeout(typeRole, typeSpeed);
      }
    }
    typeRole();
  } else if (roleEl) {
    roleEl.textContent = roles[0];
  }

  /* Nav */
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', !expanded);
      navLinks.classList.toggle('is-open');
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navToggle.setAttribute('aria-expanded', 'false');
        navLinks.classList.remove('is-open');
      });
    });
  }

  /* Virtual pet selector wired to the reference site's original canvas renderers. */
  const petSystem = document.getElementById('virtual-pet-system');
  const petPanel = document.getElementById('virtual-pet-panel');
  const petHide = document.getElementById('virtual-pet-hide');
  const petOptions = [...document.querySelectorAll('[data-pet-choice]')];

  if (petSystem && petPanel && petHide) {
    const petIds = ['cat', 'fox', 'corgi', 'hedgehog', 'owl'];
    const toCoreId = (id) => id === 'corgi' ? 'dog' : id;
    const toUiId = (id) => id === 'dog' ? 'corgi' : id;
    const readStorage = (key) => {
      try { return window.localStorage.getItem(key); } catch { return null; }
    };
    const writeStorage = (key, value) => {
      try { window.localStorage.setItem(key, value); } catch { /* Storage may be unavailable. */ }
    };
    const savedPet = readStorage('abdirimov-virtual-pet');
    let activePet = petIds.includes(toUiId(savedPet)) ? toUiId(savedPet) : 'cat';
    let petHidden = readStorage('abdirimov-virtual-pet-hidden') === 'true';
    let coreLoading = false;
    let coreReady = false;
    let loadedPet = null;
    let loadSequence = 0;

    const boot = window.__petBoot = {
      ids: ['cat', 'fox', 'dog', 'hedgehog', 'owl'],
      home: toCoreId(activePet),
      forcedHome: false,
      role: 'stay',
      entry: null,
      out: petHidden,
      hidden: petHidden,
      preserveOnOut: true,
    };

    const syncPicker = () => {
      petOptions.forEach((option) => {
        option.setAttribute('aria-pressed', String(option.dataset.petChoice === activePet));
      });
      petHide.textContent = petHidden ? 'Show pet' : 'Hide pet';
      petHide.setAttribute('aria-label', petHidden ? 'Show your saved pet' : 'Hide your pet');
    };
    const dispatchVisibility = () => window.dispatchEvent(new Event('pets:out'));

    /* Give the original pet modules the same picker geometry and pointer signals they expect. */
    let pickerOpen = false;
    let pickerCloseTimer = 0;
    let lastPointerType = '';
    const pickerButtons = new Map(
      [...petPanel.querySelectorAll('[data-pick]')].map((button) => [button.dataset.pick, button])
    );
    const setPickerOpen = (open) => {
      window.clearTimeout(pickerCloseTimer);
      pickerOpen = Boolean(open);
      petPanel.classList.toggle('is-open', pickerOpen);
      if (!pickerOpen) pickerApi.hover = null;
    };
    const closePickerSoon = (delay) => {
      window.clearTimeout(pickerCloseTimer);
      pickerCloseTimer = window.setTimeout(() => {
        if (pickerApi.held || petPanel.contains(document.activeElement)) return;
        setPickerOpen(false);
      }, delay);
    };
    const pickerApi = {
      get open() { return pickerOpen && !petPanel.hidden; },
      hover: null,
      rect(id) { return pickerButtons.get(id)?.getBoundingClientRect() || null; },
      panelRect() { return petPanel.getBoundingClientRect(); },
      held: false,
      guard: null,
      hold(on) {
        pickerApi.held = Boolean(on);
        petPanel.classList.toggle('is-held', pickerApi.held);
        if (pickerApi.held) setPickerOpen(true);
        else if (!petPanel.matches(':hover')) closePickerSoon(450);
      },
    };
    boot.pick = pickerApi;

    petPanel.addEventListener('pointerenter', (event) => {
      lastPointerType = event.pointerType;
      if (event.pointerType === 'mouse') setPickerOpen(true);
    });
    petPanel.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'mouse') setPickerOpen(true);
    }, { passive: true });
    petPanel.addEventListener('pointerover', (event) => {
      if (event.pointerType !== 'mouse') return;
      const button = event.target.closest('[data-pick]');
      if (button) pickerApi.hover = button.dataset.pick;
    });
    petPanel.addEventListener('pointerout', (event) => {
      if (event.pointerType !== 'mouse') return;
      const button = event.target.closest('[data-pick]');
      if (button && !button.contains(event.relatedTarget) && pickerApi.hover === button.dataset.pick) {
        pickerApi.hover = null;
      }
    });
    petPanel.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') closePickerSoon(pickerApi.held ? 1600 : 450);
    });
    petPanel.addEventListener('pointerdown', (event) => { lastPointerType = event.pointerType; }, true);
    petPanel.addEventListener('focusin', () => setPickerOpen(true));
    petPanel.addEventListener('focusout', (event) => {
      if (!petPanel.contains(event.relatedTarget)) closePickerSoon(300);
    });

    const loadPetModule = (id) => {
      const referenceId = toCoreId(id);
      if (!boot.ids.includes(referenceId)) return;
      const sequence = ++loadSequence;
      const script = document.createElement('script');
      script.src = `assets/pets/${referenceId}.js?v=reference-pets-2`;
      script.async = false;
      script.onload = () => {
        script.remove();
        if (sequence === loadSequence) loadedPet = referenceId;
      };
      script.onerror = () => {
        script.remove();
        if (sequence === loadSequence) loadedPet = null;
        console.error(`Could not load the original ${referenceId} pet module.`);
      };
      document.head.appendChild(script);
    };
    window.__petLoad = loadPetModule;

    const startPetEngine = () => {
      if (coreLoading || coreReady || petHidden || prefersReducedMotion) return;
      coreLoading = true;
      const script = document.createElement('script');
      script.src = 'assets/pets/core.js?v=reference-pets-2';
      script.async = false;
      script.onload = () => {
        script.remove();
        coreLoading = false;
        coreReady = true;
        loadPetModule(toCoreId(activePet));
      };
      script.onerror = () => {
        script.remove();
        coreLoading = false;
        console.error('Could not load the original pet animation core.');
      };
      document.head.appendChild(script);
    };

    const choosePet = (id) => {
      if (!petIds.includes(id)) return;
      activePet = id;
      boot.home = toCoreId(id);
      writeStorage('abdirimov-virtual-pet', id);
      syncPicker();
      if (petHidden) {
        boot.want = boot.home;
        return;
      }
      if (window.__petSwitch && window.__petSwitch(boot.home)) return;
      boot.want = boot.home;
      if (coreReady && !coreLoading) loadPetModule(boot.home);
      else startPetEngine();
    };

    petPanel.addEventListener('click', (event) => {
      const option = event.target.closest('[data-pet-choice]');
      if (!option || !petPanel.contains(option)) return;

      const pointerType = event.pointerType || lastPointerType;
      if (event.detail && pointerType === 'mouse' && pickerApi.guard) {
        let caught = false;
        try { caught = pickerApi.guard(toCoreId(option.dataset.petChoice)); } catch { /* A pet may release its guard mid-click. */ }
        if (caught) {
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
      }
      if (event.detail) option.blur();
      choosePet(option.dataset.petChoice);
    });
    petHide.addEventListener('click', () => {
      if (petHidden) {
        petHidden = false;
        boot.hidden = false;
        boot.out = false;
        writeStorage('abdirimov-virtual-pet-hidden', 'false');
        syncPicker();
        if (coreReady) {
          dispatchVisibility();
          if (loadedPet !== toCoreId(activePet)) {
            window.setTimeout(() => {
              if (window.__petSwitch && window.__petSwitch(toCoreId(activePet))) return;
              boot.want = toCoreId(activePet);
              loadPetModule(boot.home);
            }, 80);
          }
        } else startPetEngine();
        return;
      }
      petHidden = true;
      boot.hidden = true;
      boot.out = true;
      writeStorage('abdirimov-virtual-pet-hidden', 'true');
      syncPicker();
      dispatchVisibility();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !petHidden) startPetEngine();
    });

    syncPicker();
    if (!petHidden && !prefersReducedMotion) {
      const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 250));
      idle(startPetEngine, { timeout: 1800 });
    }
  }

  /* Scroll reveal */
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    document.querySelectorAll('.reveal').forEach((el) => obs.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
  }

  /* Active section nav */
  const sections = document.querySelectorAll('[data-section]');
  const navItems = document.querySelectorAll('.nav__link');

  if (sections.length && navItems.length && 'IntersectionObserver' in window) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio > 0.4) {
            navItems.forEach((link) => {
              const href = link.getAttribute('href').substring(1);
              link.classList.toggle('active', href === entry.target.id);
            });
          }
        });
      },
      { threshold: [0.4], rootMargin: '-15% 0px -15% 0px' }
    );
    sections.forEach((s) => navObs.observe(s));
  }

  /* Contact form */
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  const successOverlay = document.getElementById('form-success');
  const successClose = document.getElementById('form-success-close');

  if (form && statusEl) {
    form.addEventListener('submit', async (e) => {
      if (!form.checkValidity()) {
        e.preventDefault();
        form.reportValidity();
        return;
      }

      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;

      statusEl.textContent = 'Sending…';
      statusEl.className = 'form-status loading';

      try {
        const formData = new FormData(form);
        const res = await fetch(form.action, {
          method: 'POST',
          body: formData,
          headers: { Accept: 'application/json' },
        });

        if (res.ok) {
          form.reset();
          statusEl.textContent = '';
          statusEl.className = 'form-status';
          if (successOverlay) {
            successOverlay.setAttribute('aria-hidden', 'false');
            successOverlay.classList.add('is-visible');
          }
        } else {
          statusEl.textContent = 'Error. Please try again.';
          statusEl.className = 'form-status error';
        }
      } catch (err) {
        statusEl.textContent = 'Network error. Try again.';
        statusEl.className = 'form-status error';
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    if (successClose && successOverlay) {
      successClose.addEventListener('click', () => {
        successOverlay.setAttribute('aria-hidden', 'true');
        successOverlay.classList.remove('is-visible');
      });
    }
  }
})();
