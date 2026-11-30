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

  // The floating button is hidden only while another booking button is on screen.
  const bookingEndpoints = [
    document.querySelector(".hero .button"),
    document.querySelector(".booking-button")
  ].filter(Boolean);
  const visibleEndpoints = new Set();
  const booking = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= 0.5) {
        visibleEndpoints.add(entry.target);
      } else {
        visibleEndpoints.delete(entry.target);
      }
    }
    document.body.classList.toggle("show-mobile-book", visibleEndpoints.size === 0);
  }, { threshold: 0.5 });
  bookingEndpoints.forEach((element) => booking.observe(element));
}


{
  const dialog = document.querySelector("#booking-dialog");
  const title = document.querySelector("#booking-dialog-title");
  const openers = document.querySelectorAll("[data-booking-open]");
  const panels = dialog.querySelectorAll("[data-booking-step]");
  const continueButton = dialog.querySelector('[data-booking-step="discount"] [data-booking-action="continue"]');
  const reservationUrl = dialog.dataset.reservationUrl;
  const titles = {
    question: "ご予約前の確認",
    discount: "釧路割引のご案内",
    preparing: "予約受付準備中"
  };
  let opener;

  if (reservationUrl) {
    continueButton.disabled = false;
    continueButton.classList.remove("is-preparing");
    continueButton.querySelector("span").textContent = "予約サイトへ進む";
  }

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
