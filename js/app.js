(function () {
  "use strict";

  /* ------------------------------ Helpers ------------------------------ */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  function esc(str) {
    const div = document.createElement("div");
    div.textContent = String(str);
    return div.innerHTML;
  }

  function formatPrice(n) {
    return `$${n}`;
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function todayISO() {
    const d = new Date();
    const off = d.getTimezoneOffset();
    return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
  }

  function genRef() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return "DE-" + s;
  }

  const STORAGE = {
    theme: "RideFlow_theme",
    bookings: "RideFlow_bookings"
  };

  /* -------------------------------- State -------------------------------- */
  const state = {
    filters: { search: "", category: "all", fuel: "all", maxPrice: 150, sort: "recommended" },
    pendingCarId: null
  };

  /* -------------------------------- Toast -------------------------------- */
  function showToast(message, type = "default") {
    const container = $("#toastContainer");
    const toast = document.createElement("div");
    toast.className = "toast" + (type === "error" ? " toast--error" : "");
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "opacity .25s ease, transform .25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  /* -------------------------------- Theme -------------------------------- */
  function initTheme() {
    const saved = localStorage.getItem(STORAGE.theme);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    $("#themeToggle").setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem(STORAGE.theme, next);
  }

  /* ------------------------------ Mobile nav ------------------------------ */
  function initMobileNav() {
    const burger = $("#navBurger");
    const menu = $("#navMenu");
    burger.addEventListener("click", () => {
      const open = menu.classList.toggle("is-open");
      document.body.classList.toggle("nav-open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("#navMenu a").forEach((a) =>
      a.addEventListener("click", () => {
        menu.classList.remove("is-open");
        document.body.classList.remove("nav-open");
        burger.setAttribute("aria-expanded", "false");
      })
    );
  }

  /* ------------------------------ Reveal animation ------------------------------ */
  let revealObserver;
  function initReveal() {
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    $$(".reveal").forEach((el) => revealObserver.observe(el));
  }

  /* -------------------------------- Router -------------------------------- */
  const VIEWS = ["home", "cars", "detail", "book", "bookings"];

  function parseHash() {
    const h = (location.hash || "#home").slice(1);
    if (h.startsWith("car-")) return { view: "detail", id: Number(h.slice(4)) };
    if (VIEWS.includes(h)) return { view: h };
    return { view: "home" };
  }

  function showView(view) {
    $$(".view").forEach((sec) => sec.classList.toggle("active", sec.dataset.view === view));
    $$("[data-view-link]").forEach((a) =>
      a.classList.toggle("is-active", a.dataset.viewLink === view || (view === "detail" && a.dataset.viewLink === "cars"))
    );
  }

  function handleRoute() {
    const route = parseHash();
    showView(route.view);
    window.scrollTo({ top: 0, behavior: "instant" in document.documentElement.style ? "instant" : "auto" });

    if (route.view === "cars") renderCarGrid();
    if (route.view === "detail") renderDetail(route.id);
    if (route.view === "book") renderBookView();
    if (route.view === "bookings") renderBookingsList();

    initReveal();
  }

  /* -------------------------------- Car card -------------------------------- */
  function carCardHTML(car) {
    const unavailable = !car.available;
    return `
    <article class="car-card ${unavailable ? "car-card--unavailable" : ""}" data-id="${car.id}">
      <div class="car-card__media">
        <img src="${car.image}" alt="${esc(car.name)}" class="car-card__img" loading="lazy">
        <span class="car-card__status">
          <span class="gauge-dot"></span> ${unavailable ? "Booked" : "Available"}
        </span>
      </div>
      <div class="car-card__body">
        <div class="car-card__top">
          <div>
            <div class="car-card__name">${esc(car.name)}</div>
            <div class="car-card__brand">${esc(car.brand)} · ${esc(car.category)}</div>
          </div>
          <div class="plate"><b>${formatPrice(car.price)}</b><span>/day</span></div>
        </div>
        <div class="car-card__specs">
          <span><svg class="icon"><use href="#icon-fuel"/></svg>${esc(car.fuel)}</span>
          <span><svg class="icon"><use href="#icon-seat"/></svg>${car.seats} seats</span>
          <span><svg class="icon"><use href="#icon-gear"/></svg>${esc(car.transmission)}</span>
        </div>
        <div class="car-card__rating"><svg class="icon"><use href="#icon-star"/></svg>${car.rating.toFixed(1)}</div>
        <div class="car-card__actions">
          <button type="button" class="btn btn--outline btn--sm" data-view-car="${car.id}">View Details</button>
          <button type="button" class="btn btn--primary btn--sm" data-book-car="${car.id}" ${unavailable ? "disabled" : ""}>Book Now</button>
        </div>
      </div>
    </article>`;
  }

  function attachCardEvents(container) {
    container.addEventListener("click", (e) => {
      const viewBtn = e.target.closest("[data-view-car]");
      const bookBtn = e.target.closest("[data-book-car]");
      if (viewBtn) location.hash = `car-${viewBtn.dataset.viewCar}`;
      if (bookBtn) {
        state.pendingCarId = Number(bookBtn.dataset.bookCar);
        location.hash = "book";
      }
    });
  }

  /* -------------------------------- Home view -------------------------------- */
  function renderHeroStats() {
    const total = CARS.length;
    const available = CARS.filter((c) => c.available).length;
    const avgRating = (CARS.reduce((sum, c) => sum + c.rating, 0) / total).toFixed(1);
    $("#heroStats").innerHTML = `
      <div class="stat-chip"><span class="stat-chip__value">${total}</span><span class="stat-chip__label">Vehicles in the fleet</span></div>
      <div class="stat-chip"><span class="stat-chip__value">${available}</span><span class="stat-chip__label">Available right now</span></div>
      <div class="stat-chip"><span class="stat-chip__value">${avgRating}★</span><span class="stat-chip__label">Average driver rating</span></div>
    `;
  }

  function renderFeatured() {
    const featured = CARS.filter((c) => c.available)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 3);
    const grid = $("#featuredGrid");
    grid.innerHTML = featured.map(carCardHTML).join("");
    attachCardEvents(grid);
  }

  /* -------------------------------- Cars view -------------------------------- */
  function populateFilterOptions() {
    const categories = [...new Set(CARS.map((c) => c.category))].sort();
    const fuels = [...new Set(CARS.map((c) => c.fuel))].sort();

    const catSelect = $("#filterCategory");
    categories.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      catSelect.appendChild(opt);
    });

    const fuelSelect = $("#filterFuel");
    fuels.forEach((f) => {
      const opt = document.createElement("option");
      opt.value = f;
      opt.textContent = f;
      fuelSelect.appendChild(opt);
    });

    const carSelect = $("#fCar");
    CARS.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = `${c.name} — ${formatPrice(c.price)}/day${c.available ? "" : " (Currently unavailable)"}`;
      if (!c.available) opt.disabled = true;
      carSelect.appendChild(opt);
    });
  }

  function getFilteredCars() {
    const f = state.filters;
    let list = CARS.filter((c) => {
      const matchesSearch = (c.name + " " + c.brand).toLowerCase().includes(f.search.toLowerCase());
      const matchesCategory = f.category === "all" || c.category === f.category;
      const matchesFuel = f.fuel === "all" || c.fuel === f.fuel;
      const matchesPrice = c.price <= f.maxPrice;
      return matchesSearch && matchesCategory && matchesFuel && matchesPrice;
    });

    switch (f.sort) {
      case "price-asc": list.sort((a, b) => a.price - b.price); break;
      case "price-desc": list.sort((a, b) => b.price - a.price); break;
      case "rating-desc": list.sort((a, b) => b.rating - a.rating); break;
      case "name-asc": list.sort((a, b) => a.name.localeCompare(b.name)); break;
      default: list.sort((a, b) => b.available - a.available || b.rating - a.rating);
    }
    return list;
  }

  function renderCarGrid() {
    const list = getFilteredCars();
    const grid = $("#carGrid");
    const empty = $("#carsEmpty");
    const count = $("#resultsCount");

    grid.innerHTML = list.map(carCardHTML).join("");
    attachCardEvents(grid);

    grid.hidden = list.length === 0;
    empty.hidden = list.length !== 0;
    count.textContent = `${list.length} car${list.length === 1 ? "" : "s"} found`;
  }

  function initFilterBar() {
    populateFilterOptions();

    $("#filterSearch").addEventListener("input", (e) => {
      state.filters.search = e.target.value;
      renderCarGrid();
    });
    $("#filterCategory").addEventListener("change", (e) => {
      state.filters.category = e.target.value;
      renderCarGrid();
    });
    $("#filterFuel").addEventListener("change", (e) => {
      state.filters.fuel = e.target.value;
      renderCarGrid();
    });
    $("#filterPrice").addEventListener("input", (e) => {
      state.filters.maxPrice = Number(e.target.value);
      $("#priceOut").textContent = formatPrice(state.filters.maxPrice);
      renderCarGrid();
    });
    $("#filterSort").addEventListener("change", (e) => {
      state.filters.sort = e.target.value;
      renderCarGrid();
    });

    const doReset = () => {
      state.filters = { search: "", category: "all", fuel: "all", maxPrice: 150, sort: "recommended" };
      $("#filterSearch").value = "";
      $("#filterCategory").value = "all";
      $("#filterFuel").value = "all";
      $("#filterPrice").value = 150;
      $("#priceOut").textContent = "$150";
      $("#filterSort").value = "recommended";
      renderCarGrid();
    };
    $("#resetFilters").addEventListener("click", doReset);
    $("#emptyReset").addEventListener("click", doReset);
  }

  /* -------------------------------- Detail view -------------------------------- */
  function renderDetail(id) {
    const car = CARS.find((c) => c.id === id);
    const wrap = $("#detailContent");
    if (!car) {
      wrap.innerHTML = `<div class="empty-state"><p>That car couldn't be found.</p></div>`;
      return;
    }
    wrap.innerHTML = `
      <div class="detail">
        <div class="detail__media">
          <img src="${car.image}" alt="${esc(car.name)}" class="detail__img">
        </div>
        <div class="detail__info">
          <div class="detail__top">
            <div>
              <div class="detail__brand">${esc(car.brand)} · ${esc(car.category)}</div>
              <h1 class="detail__name">${esc(car.name)}</h1>
              <div class="detail__rating"><svg class="icon"><use href="#icon-star"/></svg>${car.rating.toFixed(1)} rating · <span class="gauge-dot" style="margin-left:6px"></span>&nbsp;${car.available ? "Available now" : "Currently booked"}</div>
            </div>
          </div>
          <p class="detail__desc">${esc(car.desc)}</p>

          <div class="spec-grid">
            <div class="spec-item"><svg class="icon"><use href="#icon-fuel"/></svg><span><span class="spec-item__label">Fuel type</span><span class="spec-item__value">${esc(car.fuel)}</span></span></div>
            <div class="spec-item"><svg class="icon"><use href="#icon-seat"/></svg><span><span class="spec-item__label">Seats</span><span class="spec-item__value">${car.seats}</span></span></div>
            <div class="spec-item"><svg class="icon"><use href="#icon-gear"/></svg><span><span class="spec-item__label">Transmission</span><span class="spec-item__value">${esc(car.transmission)}</span></span></div>
            <div class="spec-item"><svg class="icon"><use href="#icon-plate"/></svg><span><span class="spec-item__label">Daily rate</span><span class="spec-item__value">${formatPrice(car.price)}</span></span></div>
          </div>

          <ul class="feature-list">
            ${car.features.map((f) => `<li><svg class="icon"><use href="#icon-check"/></svg>${esc(f)}</li>`).join("")}
          </ul>

          <div class="detail__price-row">
            <div class="plate" style="font-size:1.1rem"><b>${formatPrice(car.price)}</b><span> /day</span></div>
            <button type="button" class="btn btn--primary" id="detailBookBtn" ${car.available ? "" : "disabled"}>
              ${car.available ? "Book This Car" : "Currently Unavailable"}
            </button>
          </div>
        </div>
      </div>`;

    const bookBtn = $("#detailBookBtn");
    if (bookBtn) {
      bookBtn.addEventListener("click", () => {
        state.pendingCarId = car.id;
        location.hash = "book";
      });
    }
  }

  /* -------------------------------- Book view -------------------------------- */
  function renderSummary(car) {
    const summary = $("#summaryCard");
    if (!car) {
      summary.className = "summary-card summary-card--empty";
      summary.innerHTML = `<p>Pick a car from the fleet to see it here, or choose one from the dropdown.</p>`;
      return;
    }
    summary.className = "summary-card";
    summary.innerHTML = `
      <img src="${car.image}" alt="${esc(car.name)}" class="summary-card__img">
      <div class="summary-card__name">${esc(car.name)}</div>
      <div class="summary-card__meta">${esc(car.brand)} · ${esc(car.category)} · ${car.seats} seats · ${esc(car.transmission)}</div>
      <div class="summary-card__price">${formatPrice(car.price)}<span> / day</span></div>
    `;
  }

  function renderBookView() {
    const form = $("#bookingForm");
    form.reset();
    clearFormErrors();
    $("#confirmationPanel").hidden = true;
    $(".book-layout").style.display = "";

    const pickupInput = $("#fPickup");
    const returnInput = $("#fReturn");
    pickupInput.min = todayISO();
    returnInput.min = todayISO();

    const carSelect = $("#fCar");
    if (state.pendingCarId) {
      carSelect.value = String(state.pendingCarId);
      const car = CARS.find((c) => c.id === state.pendingCarId);
      renderSummary(car);
      state.pendingCarId = null;
    } else {
      carSelect.value = "";
      renderSummary(null);
    }
  }

  const validators = {
    fName: (v) => (v.trim().length >= 2 ? "" : "Please enter your full name."),
    fEmail: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Enter a valid email address."),
    fPhone: (v) => (/^[+0-9()\-\s]{7,}$/.test(v.trim()) ? "" : "Enter a valid phone number."),
    fPickup: (v) => (v && v >= todayISO() ? "" : "Choose a pickup date of today or later."),
    fReturn: (v) => {
      const pickup = $("#fPickup").value;
      if (!v) return "Choose a return date.";
      if (pickup && v <= pickup) return "Return date must be after the pickup date.";
      return "";
    },
    fCar: (v) => (v ? "" : "Please choose a car.")
  };

  function clearFormErrors() {
    Object.keys(validators).forEach((id) => {
      const errEl = $(`#err-${id}`);
      if (errEl) errEl.textContent = "";
      const input = $(`#${id}`);
      if (input) input.removeAttribute("data-touched");
    });
  }

  function validateField(id) {
    const input = $(`#${id}`);
    const msg = validators[id](input.value);
    $(`#err-${id}`).textContent = msg;
    input.setAttribute("data-touched", "true");
    return msg === "";
  }

  function validateForm() {
    let valid = true;
    Object.keys(validators).forEach((id) => {
      if (!validateField(id)) valid = false;
    });
    return valid;
  }

  function loadBookings() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE.bookings)) || [];
    } catch {
      return [];
    }
  }

  function saveBookings(list) {
    localStorage.setItem(STORAGE.bookings, JSON.stringify(list));
  }

  function initBookingForm() {
    const form = $("#bookingForm");

    Object.keys(validators).forEach((id) => {
      const input = $(`#${id}`);
      input.addEventListener("blur", () => validateField(id));
    });

    $("#fCar").addEventListener("change", (e) => {
      const car = CARS.find((c) => c.id === Number(e.target.value));
      renderSummary(car || null);
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateForm()) {
        showToast("Please fix the highlighted fields.", "error");
        return;
      }

      const car = CARS.find((c) => c.id === Number($("#fCar").value));
      const booking = {
        ref: genRef(),
        carId: car.id,
        carName: car.name,
        name: $("#fName").value.trim(),
        email: $("#fEmail").value.trim(),
        phone: $("#fPhone").value.trim(),
        pickup: $("#fPickup").value,
        return: $("#fReturn").value,
        notes: $("#fNotes").value.trim(),
        status: "Confirmed",
        createdAt: Date.now()
      };

      const bookings = loadBookings();
      bookings.push(booking);
      saveBookings(bookings);

      $("#confirmationRef").textContent = booking.ref;
      $("#confirmationDetail").textContent =
        `${car.name} · ${formatDate(booking.pickup)} to ${formatDate(booking.return)}`;
      $(".book-layout").style.display = "none";
      $("#confirmationPanel").hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast("Booking confirmed — reference " + booking.ref);
    });
  }

  /* -------------------------------- Bookings history view -------------------------------- */
  function bookingItemHTML(b) {
    const cancelled = b.status === "Cancelled";
    return `
    <div class="booking-item" data-ref="${esc(b.ref)}">
      <span class="booking-item__ref">${esc(b.ref)}</span>
      <div>
        <div class="booking-item__car">${esc(b.carName)}</div>
        <div class="booking-item__dates">${formatDate(b.pickup)} → ${formatDate(b.return)} · ${esc(b.name)}</div>
      </div>
      <span class="status-badge ${cancelled ? "status-badge--cancelled" : "status-badge--confirmed"}">${esc(b.status)}</span>
      ${cancelled ? "" : `<button type="button" class="btn btn--outline btn--sm" data-cancel="${esc(b.ref)}">Cancel</button>`}
    </div>`;
  }

  function renderBookingsList() {
    const bookings = loadBookings().sort((a, b) => b.createdAt - a.createdAt);
    const list = $("#bookingsList");
    const empty = $("#bookingsEmpty");

    list.innerHTML = bookings.map(bookingItemHTML).join("");
    list.hidden = bookings.length === 0;
    empty.hidden = bookings.length !== 0;

    list.querySelectorAll("[data-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("Cancel this booking?")) return;
        const all = loadBookings();
        const target = all.find((b) => b.ref === btn.dataset.cancel);
        if (target) target.status = "Cancelled";
        saveBookings(all);
        renderBookingsList();
        showToast("Booking cancelled.");
      });
    });
  }

  /* -------------------------------- Init -------------------------------- */
  function init() {
    $("#year").textContent = new Date().getFullYear();

    initTheme();
    $("#themeToggle").addEventListener("click", toggleTheme);
    initMobileNav();

    renderHeroStats();
    renderFeatured();
    initFilterBar();
    initBookingForm();

    window.addEventListener("hashchange", handleRoute);
    handleRoute();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
