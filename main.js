// Hotel Unu: cabecera, portada con zoom de la palabra, lista con vista previa, habitaciones que se expanden y reserva en pasos. Sin librerías.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Cabecera: transparente sobre la portada, sólida al bajar
  const nb = document.querySelector("[data-nb]");
  const drawer = document.getElementById("drawer");
  const burger = document.querySelector(".nb-burger");
  if (nb) {
    const set = () => nb.classList.toggle("solid", scrollY > 40 || (drawer && drawer.classList.contains("open")));
    addEventListener("scroll", set, { passive: true });
    set();
  }
  if (burger && drawer) {
    burger.addEventListener("click", () => {
      const open = burger.getAttribute("aria-expanded") !== "true";
      burger.setAttribute("aria-expanded", String(open));
      drawer.classList.toggle("open", open);
      nb && nb.classList.toggle("solid", open || scrollY > 40);
    });
    drawer.addEventListener("click", (e) => { if (e.target.closest("a")) { burger.setAttribute("aria-expanded", "false"); drawer.classList.remove("open"); } });
  }

  // Portada: --p (0 a 1) = avance del scroll sobre la pista; el CSS lo convierte en el zoom de la palabra y la aparición del titular
  const zt = document.querySelector("[data-zoom]");
  if (zt && !reduce) {
    let tick = false;
    const hero = zt.querySelector(".zt-hero");
    const upd = () => {
      tick = false;
      const span = zt.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -zt.getBoundingClientRect().top / Math.max(1, span)));
      zt.style.setProperty("--p", p.toFixed(4));
      hero.classList.toggle("ready", p > 0.7);
    };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener("resize", upd);
    upd();
  } else if (zt) {
    zt.querySelector(".zt-hero").classList.add("ready");
  }

  // Lista «Qué ofrecemos»: la foto sigue al cursor
  const rows = document.querySelector("[data-peek]");
  const peek = document.querySelector(".peek");
  if (rows && peek && matchMedia("(hover: hover) and (min-width: 900px)").matches) {
    const imgs = [...peek.querySelectorAll("img")];
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const loop = () => { cx += (x - cx) * 0.14; cy += (y - cy) * 0.14; peek.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; raf = requestAnimationFrame(loop); };
    rows.addEventListener("mousemove", (e) => { x = e.clientX + 28; y = e.clientY - 120; });
    rows.querySelectorAll(".row").forEach((r) => {
      r.addEventListener("mouseenter", (e) => { x = cx = e.clientX + 28; y = cy = e.clientY - 120; imgs.forEach((im, i) => im.classList.toggle("on", i === Number(r.dataset.i))); peek.classList.add("show"); if (!raf) raf = requestAnimationFrame(loop); });
    });
    rows.addEventListener("mouseleave", () => { peek.classList.remove("show"); cancelAnimationFrame(raf); raf = 0; });
  }

  // Habitaciones: el panel activo se expande (clic, cursor o teclado)
  document.querySelectorAll("[data-acc]").forEach((acc) => {
    const ps = [...acc.querySelectorAll(".ap")];
    const on = (p) => ps.forEach((q) => { const a = q === p; q.classList.toggle("on", a); q.querySelector(".ap-h").setAttribute("aria-expanded", String(a)); });
    ps.forEach((p) => {
      p.querySelector(".ap-h").addEventListener("click", () => on(p));
      p.addEventListener("focusin", () => on(p));
      if (matchMedia("(hover: hover)").matches) p.addEventListener("mouseenter", () => on(p));
    });
  });

  // Formularios: mensaje de WhatsApp con lo escrito; la reserva va en tres pasos y se rellena con los datos de la portada
  const lineOf = (el) => {
    const v = (el.value || "").trim();
    if (!v) return "";
    const lab = el.closest("label") && el.closest("label").querySelector("span");
    return `${lab ? lab.textContent.trim() : el.name}: ${v}`;
  };
  document.querySelectorAll("[data-wa-form]").forEach((form) => {
    const q = new URLSearchParams(location.search);
    ["llegada", "salida", "huespedes"].forEach((n) => { const el = form.elements[n]; if (el && q.get(n)) el.value = q.get(n); });
    const hab = form.elements.habitacion;
    if (hab && q.get("hab")) [...hab.options].forEach((o) => { if (o.dataset.slug === q.get("hab")) hab.value = o.value; });
    if (form.elements.paquete && q.get("paquete") === "bodas") form.elements.paquete.checked = true;

    if (form.dataset.waForm === "ms") {
      const steps = [...form.querySelectorAll("[data-step]")];
      const prog = [...form.querySelectorAll(".ms-prog li")];
      const prev = form.querySelector("[data-prev]"), next = form.querySelector("[data-next]"), send = form.querySelector("[data-send]");
      let cur = 0;
      const render = () => {
        steps.forEach((s, i) => s.classList.toggle("on", i === cur));
        prog.forEach((p, i) => p.classList.toggle("on", i <= cur));
        prev.hidden = cur === 0; next.hidden = cur === steps.length - 1; send.hidden = cur !== steps.length - 1;
      };
      next.addEventListener("click", () => {
        const bad = [...steps[cur].querySelectorAll("input,select,textarea")].find((el) => !el.checkValidity());
        if (bad) { bad.reportValidity(); return; }
        cur = Math.min(steps.length - 1, cur + 1); render();
      });
      prev.addEventListener("click", () => { cur = Math.max(0, cur - 1); render(); });
      render();
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const lines = [...form.querySelectorAll("input:not([type=checkbox]):not([type=hidden]), select, textarea")].map(lineOf).filter(Boolean);
      form.querySelectorAll("input[type=checkbox][name]:checked").forEach((c) => lines.push(`Paquete: ${c.value}`));
      const txt = [form.dataset.waIntro || "Hola, les escribo desde la web.", ...lines].join("\n");
      window.open(`${form.action}?text=${encodeURIComponent(txt)}`, "_blank", "noopener");
    });
  });
})();
