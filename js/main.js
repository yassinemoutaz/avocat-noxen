(function () {
  "use strict";

  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = () => window.matchMedia("(max-width: 1024px)").matches;
  const reduce = prefersReduced;

  /* ======================================================================
     HERO INTRO (no preloader — runs once on load)
     ====================================================================== */
  const words = gsap.utils.toArray(".hero__word");
  gsap.set([".hero__eyebrow", ".hero__intro", ".hero__actions", ".hero__scroll"], { autoAlpha: 0, y: 22 });
  if (!reduce) words.forEach((w) => gsap.set(w, { y: "115%", rotate: 3 }));

  const runHeroIntro = () => {
    if (reduce) {
      gsap.set([".hero__eyebrow", ".hero__intro", ".hero__actions", ".hero__scroll"], { autoAlpha: 1, y: 0 });
      gsap.set(words, { y: 0, rotate: 0 });
      return;
    }
    const tl = gsap.timeline({ delay: 0.1 });
    tl.to(".hero__eyebrow", { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" })
      .to(words, { y: 0, rotate: 0, duration: 0.85, stagger: 0.05, ease: "power4.out" }, 0.05)
      .to(".hero__intro", { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out" }, 0.55)
      .to(".hero__actions", { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" }, 0.72)
      .to(".hero__scroll", { autoAlpha: 1, duration: 0.5 }, 0.95);
  };

  function startWhenReady() {
    runHeroIntro();
    startMarquee();
    ScrollTrigger.refresh();
    setTimeout(() => ScrollTrigger.refresh(), 300);
  }
  if (document.readyState === "complete") startWhenReady();
  else window.addEventListener("load", startWhenReady);

  /* ======================================================================
     SCROLL PROGRESS + HEADER STATE
     ====================================================================== */
  gsap.to("#progress span", {
    scaleX: 1, ease: "none",
    scrollTrigger: {
      start: 0, end: "max", scrub: 0.3,
      onUpdate: (self) => {
        document.getElementById("header").classList.toggle("is-scrolled", self.progress > 0.004);
      }
    }
  });

  /* ======================================================================
     HERO PARALLAX (scroll away)
     ====================================================================== */
  gsap.to(".hero__bg", {
    yPercent: 12, scale: 1.08, ease: "none",
    scrollTrigger: { trigger: "#accueil", start: "top top", end: "bottom top", scrub: true }
  });
  gsap.to(".hero__inner", {
    yPercent: 20, autoAlpha: 0.3, ease: "none",
    scrollTrigger: { trigger: "#accueil", start: "top top", end: "bottom top", scrub: true }
  });

  /* ======================================================================
     MARQUEE
     ====================================================================== */
  const marqueeTrack = document.querySelector(".marquee__track");
  function startMarquee() {
    if (reduce || !marqueeTrack) return;
    const seeded = () => gsap.fromTo(marqueeTrack, { x: 0 }, { x: () => -(marqueeTrack.scrollWidth / 2), duration: 30, ease: "none", repeat: -1 });
    seeded();
    addEventListener("resize", () => { gsap.killTweensOf(marqueeTrack); seeded(); });
  }

  /* ======================================================================
     REVEAL ON SCROLL (general)
     ====================================================================== */
  gsap.utils.toArray("[data-reveal]").forEach((el) => {
    ScrollTrigger.create({
      trigger: el, start: "top 88%", once: true,
      onEnter: () => gsap.fromTo(el, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" })
    });
  });

  /* ======================================================================
     STATS COUNTERS
     ====================================================================== */
  gsap.utils.toArray("[data-count]").forEach((el) => {
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || "";
    const obj = { val: 0 };
    ScrollTrigger.create({
      trigger: el, start: "top 88%", once: true,
      onEnter: () => gsap.to(obj, {
        val: target, duration: 1.8, ease: "power2.out",
        onUpdate: () => { el.textContent = Math.round(obj.val) + suffix; }
      })
    });
  });

  /* ======================================================================
     ABOUT — word-mask reveal + image parallax
     ====================================================================== */
  const lead = document.querySelector(".about__lead");
  if (lead) {
    const text = lead.textContent.trim().replace(/\s+/g, " ");
    lead.innerHTML = text.split(" ").map((w) => `<span class="mw">${w}</span>`).join(" ");
    const mws = lead.querySelectorAll(".mw");
    gsap.set(mws, { opacity: 0.12 });
    ScrollTrigger.create({
      trigger: lead, start: "top 75%",
      onEnter: () => gsap.to(mws, { opacity: 1, duration: 0.05, stagger: 0.016, ease: "none" }),
      onLeaveBack: () => gsap.set(mws, { opacity: 0.12 })
    });
  }
  const aboutImg = document.querySelector(".about__img img");
  if (aboutImg && !reduce) {
    gsap.fromTo(aboutImg, { scale: 1.2 }, {
      scale: 1.08, ease: "none",
      scrollTrigger: { trigger: ".about__img", start: "top bottom", end: "bottom top", scrub: true }
    });
  }

  /* ======================================================================
     EXPERTISES — rotating cards (circular orbit + mouse perspective)
     Faithful port of the React card animation: equal-radius circle,
     per-card rotateZ tilt, and per-card rotateX/rotateY from the mouse.
     ====================================================================== */
  const stage = document.querySelector("[data-carousel-stage]");
  const ring = document.querySelector("[data-carousel-ring]");
  if (stage && ring) {
    const domains = [
      { icon: "balance", title: "Droit des affaires", desc: "Sociétés, contrats et contentieux commercial." },
      { icon: "home_work", title: "Droit immobilier", desc: "Ventes, baux et litiges immobiliers." },
      { icon: "diversity_1", title: "Droit de la famille", desc: "Divorce, filiation et successions." },
      { icon: "work", title: "Droit du travail", desc: "Contrats, licenciements et négociations." },
      { icon: "gavel", title: "Responsabilité", desc: "Dommages corporels et indemnisation." },
      { icon: "shield", title: "Contentieux pénal", desc: "Assistance et défense pénales." }
    ];
    // static per-card rotation (scattered look), like image.rotation in the component
    const tilts = [-10, -5, 4, 9, -7, 6];

    const cards = domains.map((d, i) => {
      const el = document.createElement("button");
      el.className = "orbit-card";
      el.setAttribute("aria-label", d.title);
      el.innerHTML = `<span class="orbit-card__inner">
          <span class="orbit-card__ico material-symbols-outlined icone-domaine">${d.icon}</span>
          <strong class="orbit-card__title">${d.title}</strong>
          <span class="orbit-card__desc">${d.desc}</span>
        </span><i class="orbit-card__shine"></i>`;
      ring.appendChild(el);
      el.addEventListener("click", () => {
        gsap.to(window, { scrollTo: { y: document.getElementById("contact").getBoundingClientRect().top + window.scrollY - 60, autoKill: false }, duration: 1.1, ease: "power3.inOut" });
      });
      return el;
    });

    const radius = 156;
    const step = 0.12;          // degrees per frame → ~7 deg/s, one turn ~50s
    let rotation = 0;
    let mx = 0.5, my = 0.5;     // normalized mouse position (0..1)

    // scroll-appearance reveal for the carousel
    gsap.set(ring, { autoAlpha: 0, scale: 0.85 });
    ScrollTrigger.create({
      trigger: stage, start: "top 80%", once: true,
      onEnter: () => {
        gsap.to(ring, { autoAlpha: 1, scale: 1, duration: 0.9, ease: "power3.out" });
      }
    });

    stage.addEventListener("mousemove", (e) => {
      const r = stage.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width;
      my = (e.clientY - r.top) / r.height;
    });
    stage.addEventListener("mouseleave", () => { mx = 0.5; my = 0.5; });

    function render() {
      rotation += step;
      const px = (mx - 0.5) * 16;   // mouse → rotateY
      const py = (my - 0.5) * 12;   // mouse → rotateX
      cards.forEach((c, i) => {
        const angle = (i * (360 / domains.length) + rotation) * Math.PI / 180;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const front = Math.sin(angle);           // +1 at the front (bottom)
        const scale = 1 + Math.max(0, front) * 0.1;
        const opacity = 0.55 + (front + 1) / 2 * 0.45;
        c.style.transform =
          `translate(${x}px, ${y}px) rotateX(${py}deg) rotateY(${px}deg) rotateZ(${tilts[i]}deg) scale(${scale})`;
        c.style.opacity = opacity;
        c.style.zIndex = Math.round(2 + front * 10);
      });
    }
    gsap.ticker.add(render);
    if (isMobile()) {
      gsap.ticker.remove(render);      // static responsive grid
    } else if (reduce) {
      gsap.ticker.remove(render);      // reduced motion → static circle
      cards.forEach((c, i) => {
        const a = (i * (360 / domains.length)) * Math.PI / 180;
        c.style.transform = `translate(${Math.cos(a) * radius}px, ${Math.sin(a) * radius}px) rotateZ(${tilts[i]}deg)`;
        c.style.opacity = 1;
        c.style.zIndex = Math.round(2 + Math.sin(a) * 10);
      });
    }
  }

  /* ======================================================================
     PROCESS — steps reveal in a staggered staircase cascade
     ====================================================================== */
  gsap.from(".process__step", {
    opacity: 0, x: 70, y: 20, duration: 0.7, ease: "power3.out", stagger: 0.16,
    scrollTrigger: { trigger: ".process__steps", start: "top 78%", toggleActions: "play none none reverse" }
  });
  gsap.from(".process__img", {
    opacity: 0, scale: 0.94, y: 30, duration: 0.8, ease: "power3.out",
    scrollTrigger: { trigger: ".process__img", start: "top 85%", toggleActions: "play none none reverse" }
  });

  /* ======================================================================
     FAQ ACCORDION
     ====================================================================== */
  gsap.utils.toArray("[data-faq]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq__item");
      const body = item.querySelector(".faq__a");
      const open = item.classList.contains("is-open");
      document.querySelectorAll(".faq__item.is-open").forEach((o) => {
        if (o !== item) {
          o.classList.remove("is-open");
          gsap.to(o.querySelector(".faq__a"), { height: 0, duration: 0.4, ease: "power3.inOut" });
        }
      });
      if (open) {
        gsap.to(body, { height: 0, duration: 0.4, ease: "power3.inOut" });
      } else {
        gsap.set(body, { height: "auto" });
        const h = body.scrollHeight;
        gsap.fromTo(body, { height: 0 }, { height: h, duration: 0.5, ease: "power3.inOut", onComplete: () => gsap.set(body, { height: "auto" }) });
      }
      item.classList.toggle("is-open");
    });
  });

  /* ======================================================================
     CONTACT FORM
     ====================================================================== */
  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = contactForm.querySelector(".form__status");
      const required = ["name", "email", "subject", "message"];
      const empty = required.find((id) => !contactForm.querySelector("#" + id).value.trim());
      if (empty) {
        status.textContent = "Veuillez remplir tous les champs obligatoires.";
        status.className = "form__status error";
        gsap.fromTo(status, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 });
        return;
      }
      const btn = contactForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = "Envoi en cours...";
      setTimeout(() => {
        status.textContent = "Merci ! Votre demande de rendez-vous a bien été envoyée.";
        status.className = "form__status success";
        gsap.fromTo(status, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 });
        contactForm.reset();
        btn.disabled = false;
        btn.textContent = "Envoyer la demande";
      }, 1200);
    });
  }

  /* ======================================================================
     NAV — mobile + smooth anchors + active link
     ====================================================================== */
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");
  if (navToggle) {
    navToggle.addEventListener("click", () => {
      const open = navMenu.classList.toggle("is-open");
      navToggle.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", open);
    });
  }
  const anchors = document.querySelectorAll('a[href^="#"]');
  anchors.forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    if (id.length < 2) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const y = target.getBoundingClientRect().top + window.scrollY - 60;
    gsap.to(window, { scrollTo: { y, autoKill: false }, duration: 1.1, ease: "power3.inOut" });
    if (navMenu.classList.contains("is-open")) { navMenu.classList.remove("is-open"); navToggle.classList.remove("is-open"); }
  }));

  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".nav__link");
  const updateActive = () => {
    const py = window.scrollY + 120;
    let cur = navLinks[0];
    sections.forEach((s) => { if (s.offsetTop <= py) { const link = navMenu.querySelector('a[href="#' + s.id + '"]'); if (link) cur = link; } });
    navLinks.forEach((l) => l.classList.toggle("is-active", l === cur));
  };
  addEventListener("scroll", updateActive, { passive: true });

  /* ======================================================================
     BACK TO TOP + YEAR
     ====================================================================== */
  document.querySelectorAll(".back-top").forEach((b) => b.addEventListener("click", (e) => {
    e.preventDefault();
    gsap.to(window, { scrollTo: 0, duration: 1.2, ease: "power3.inOut" });
  }));
  document.getElementById("year").textContent = new Date().getFullYear();

  ScrollTrigger.refresh();
  setTimeout(() => ScrollTrigger.refresh(), 600);
})();