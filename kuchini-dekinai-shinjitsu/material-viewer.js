const ZOOM_SCALES = [1, 1.5, 2, 3, 4];

function readSheet(link) {
  const preview = link.querySelector("img");
  return {
    src: link.href,
    title: Array.from(link.closest(".sheet").querySelector("h2").children, (part) => part.textContent).join(" "),
    alt: preview.alt,
    ratio: preview.width / preview.height
  };
}

function fitWidth(stage, ratio) {
  return Math.min(stage.clientWidth, stage.clientHeight * ratio);
}

function centerPoint(stage) {
  return {
    x: (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth,
    y: (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight
  };
}

function restoreCenter(stage, point) {
  stage.scrollLeft = point.x * stage.scrollWidth - stage.clientWidth / 2;
  stage.scrollTop = point.y * stage.scrollHeight - stage.clientHeight / 2;
}

function createZoomViewer(dialog) {
  const stage = dialog.querySelector(".zoom-stage");
  const image = stage.querySelector("img");
  const title = dialog.querySelector(".zoom-title");
  const level = dialog.querySelector(".zoom-level");
  const zoomOutButton = dialog.querySelector("[data-zoom-out]");
  const zoomInButton = dialog.querySelector("[data-zoom-in]");
  let ratio = 1;
  let step = 0;

  function render() {
    const center = centerPoint(stage);
    image.style.width = `${fitWidth(stage, ratio) * ZOOM_SCALES[step]}px`;
    level.textContent = `${Math.round(ZOOM_SCALES[step] * 100)}%`;
    zoomOutButton.disabled = step === 0;
    zoomInButton.disabled = step === ZOOM_SCALES.length - 1;
    restoreCenter(stage, center);
  }

  function open(sheet) {
    ratio = sheet.ratio;
    step = 0;
    image.src = sheet.src;
    image.alt = sheet.alt;
    title.textContent = sheet.title;
    dialog.showModal();
    render();
  }

  function zoomIn() {
    step = Math.min(step + 1, ZOOM_SCALES.length - 1);
    render();
  }

  function zoomOut() {
    step = Math.max(step - 1, 0);
    render();
  }

  zoomInButton.addEventListener("click", zoomIn);
  zoomOutButton.addEventListener("click", zoomOut);
  dialog.querySelector("[data-zoom-close]").addEventListener("click", () => dialog.close());
  window.addEventListener("resize", () => { if (dialog.open) render(); });

  return { open };
}

function bindSheetLinks(viewer) {
  document.querySelectorAll(".sheet-link").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      viewer.open(readSheet(link));
    });
  });
}

function selectSheetTab(tabs, selected) {
  tabs.forEach((tab) => {
    const isSelected = tab === selected;
    tab.setAttribute("aria-selected", String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !isSelected;
  });
}

function neighborTab(tabs, current, key) {
  const last = tabs.length - 1;
  const index = tabs.indexOf(current);
  const targets = {
    ArrowRight: tabs[index === last ? 0 : index + 1],
    ArrowLeft: tabs[index === 0 ? last : index - 1],
    Home: tabs[0],
    End: tabs[last]
  };
  return targets[key];
}

function bindSheetTabs(tablist, emptyNote) {
  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));

  function choose(tab) {
    selectSheetTab(tabs, tab);
    emptyNote.hidden = true;
  }

  tabs[0].tabIndex = 0;
  tabs.forEach((tab) => tab.addEventListener("click", () => choose(tab)));
  tablist.addEventListener("keydown", (event) => {
    const next = neighborTab(tabs, event.target, event.key);
    if (!next) return;
    event.preventDefault();
    next.focus();
    choose(next);
  });
}

{
  const tablist = document.querySelector(".sheet-tabs");
  if (tablist) bindSheetTabs(tablist, document.querySelector(".sheet-empty"));

  const dialog = document.querySelector("#zoom");
  if (dialog && typeof dialog.showModal === "function") {
    bindSheetLinks(createZoomViewer(dialog));
  }
}
