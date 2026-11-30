const entranceHero = document.querySelector(".hero");
if (window.scrollY < 24 && (!window.location.hash || window.location.hash === "#top") &&
    window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  function finishEntrance(event) {
    if (event.target !== entranceHero || event.animationName !== "entrance-light") return;
    entranceHero.classList.remove("entrance-opening");
    entranceHero.removeEventListener("animationend", finishEntrance);
  }
  entranceHero.addEventListener("animationend", finishEntrance);
  entranceHero.classList.add("entrance-opening");
}

if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("motion");
  const reveals = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((element) => reveals.observe(element));

  const hero = document.querySelector(".hero");
  const bookingButton = document.querySelector("#booking .booking-button");
  let pastHero = false;
  let bookingButtonVisible = true;

  const booking = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === hero) {
        pastHero = !entry.isIntersecting && entry.boundingClientRect.bottom <= 0;
      } else {
        bookingButtonVisible = entry.isIntersecting;
      }
    }
    document.body.classList.toggle("show-mobile-book", pastHero && !bookingButtonVisible);
  });
  booking.observe(hero);
  booking.observe(bookingButton);
}


{
  const dialog = document.querySelector("#booking-dialog");
  const title = document.querySelector("#booking-dialog-title");
  const openers = document.querySelectorAll("[data-booking-open]");
  const panels = dialog.querySelectorAll("[data-booking-step]");
  const reservationUrl = dialog.dataset.reservationUrl;
  const titles = {
    question: "ご予約前の確認",
    discount: "釧路割引のご案内",
    preparing: "予約受付準備中"
  };
  let opener;

  function showStep(step) {
    title.textContent = titles[step];
    panels.forEach((panel) => { panel.hidden = panel.dataset.bookingStep !== step; });
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    title.focus({ preventScroll: true });
  }

  openers.forEach((button) => {
    button.addEventListener("click", () => {
      opener = button;
      showStep("question");
    });
  });

  dialog.addEventListener("click", (event) => {
    const action = event.target.closest("[data-booking-action]")?.dataset.bookingAction;
    if (!action) return;
    if (action !== "continue") {
      showStep(action);
    } else if (reservationUrl) {
      window.location.assign(reservationUrl);
    } else {
      showStep("preparing");
    }
  });

  dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));
}
