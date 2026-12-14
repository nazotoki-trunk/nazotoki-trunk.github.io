const ZOOM_SCALES = [1, 1.5, 2, 3, 4];

/* ---------- Zoom viewer for hint figures ---------- */

function figureTitle(link) {
  return link.closest(".item").querySelector(".pick-name").textContent;
}

function readFigure(link) {
  const preview = link.querySelector("img");
  return {
    src: link.href,
    title: figureTitle(link),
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

  function open(figure) {
    ratio = figure.ratio;
    step = 0;
    image.src = figure.src;
    image.alt = figure.alt;
    title.textContent = figure.title;
    dialog.showModal();
    render();
  }

  zoomInButton.addEventListener("click", () => { step = Math.min(step + 1, ZOOM_SCALES.length - 1); render(); });
  zoomOutButton.addEventListener("click", () => { step = Math.max(step - 1, 0); render(); });
  dialog.querySelector("[data-zoom-close]").addEventListener("click", () => dialog.close());
  window.addEventListener("resize", () => { if (dialog.open) render(); });

  return { open };
}

function bindFigureLinks(viewer) {
  document.querySelectorAll(".fig-link").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      viewer.open(readFigure(link));
    });
  });
}

/* ---------- Confirmation before answers ---------- */

const NOTE_AFTER_SHOWING = "一度表示すると、閉じても内容は見えたままになります。";
const NOTE_BEFORE_HANDOUT = "まだ受け取っていない場合は「やめる」を押してください。";

function createAsker(dialog) {
  const message = dialog.querySelector(".ask-message");
  const note = dialog.querySelector(".ask-note");
  return {
    ask(text, noteText) {
      message.textContent = text;
      note.textContent = noteText;
      dialog.returnValue = "";
      dialog.showModal();
      return new Promise((resolve) => {
        dialog.addEventListener("close", () => resolve(dialog.returnValue === "ok"), { once: true });
      });
    }
  };
}

function askWithBrowser(text, noteText) {
  return Promise.resolve(window.confirm(`${text}\n${noteText}`));
}

/* ---------- Step-by-step hints inside each item card ---------- */

function closedSteps(item) {
  return Array.from(item.querySelectorAll(".step:not(.is-open)"));
}

function openedSteps(item) {
  return Array.from(item.querySelectorAll(".step.is-open"));
}

function renderNextButton(item) {
  const button = item.querySelector(".next");
  const nextStep = closedSteps(item)[0];
  item.querySelector(".end-note").hidden = Boolean(nextStep);
  button.hidden = !nextStep;
  if (!nextStep) return;
  button.textContent = `${nextStep.dataset.label}を見る`;
  button.classList.toggle("is-answer", nextStep.hasAttribute("data-confirm"));
}

function renderPickState(item) {
  if (item.classList.contains("is-single")) return;
  const lastOpened = openedSteps(item).pop();
  item.querySelector(".pick-state").textContent = lastOpened ? `${lastOpened.dataset.label}まで表示中` : "";
}

function openStep(item, step) {
  step.classList.add("is-open");
  renderNextButton(item);
  renderPickState(item);
}

async function revealNextStep(item, ask) {
  const step = closedSteps(item)[0];
  if (!step) return;
  if (step.hasAttribute("data-confirm") && !(await ask(step.dataset.confirm, NOTE_AFTER_SHOWING))) return;
  openStep(item, step);
  step.querySelector("h3").focus();
}

function showFirstStep(item) {
  const first = closedSteps(item)[0];
  if (openedSteps(item).length === 0 && first && !first.hasAttribute("data-confirm")) openStep(item, first);
}

function onItemToggle(item) {
  if (item.open) showFirstStep(item);
}

function setupItem(item, ask) {
  item.querySelectorAll(".step h3").forEach((heading) => { heading.tabIndex = -1; });
  item.querySelector(".next").addEventListener("click", () => revealNextStep(item, ask));
  item.addEventListener("toggle", () => onItemToggle(item));
  renderNextButton(item);
}

/* ---------- Tabs for each handout ---------- */

function isUnlocked(tab) {
  return !tab.hasAttribute("data-lock");
}

function selectTab(tabs, selected) {
  tabs.forEach((tab) => {
    const isSelected = tab === selected;
    tab.setAttribute("aria-pressed", String(isSelected));
    document.getElementById(tab.getAttribute("aria-controls")).classList.toggle("is-shown", isSelected);
  });
}

async function openTab(tabs, tab, ask) {
  if (!isUnlocked(tab)) {
    if (!(await ask(tab.dataset.lock, NOTE_BEFORE_HANDOUT))) return;
    tab.removeAttribute("data-lock");
  }
  selectTab(tabs, tab);
}

function setupTabs(ask) {
  const tabs = Array.from(document.querySelectorAll(".tab"));
  tabs.forEach((tab) => tab.addEventListener("click", () => openTab(tabs, tab, ask)));
  selectTab(tabs, tabs[0]);
}

/* ---------- Items revealed one question at a time ---------- */

function lockedPicks(group) {
  return Array.from(group.querySelectorAll(".picks > li.is-locked"));
}

function renderNextPickButton(group) {
  group.querySelector(".next-pick").hidden = lockedPicks(group).length === 0;
}

function revealNextPick(group) {
  const entry = lockedPicks(group)[0];
  if (!entry) return;
  entry.classList.remove("is-locked");
  renderNextPickButton(group);
  entry.querySelector(".pick").focus();
}

function setupSequentialGroup(group) {
  Array.from(group.querySelectorAll(".picks > li")).slice(1).forEach((entry) => entry.classList.add("is-locked"));
  group.querySelector(".next-pick").addEventListener("click", () => revealNextPick(group));
  renderNextPickButton(group);
}

{
  const askDialog = document.querySelector("#ask");
  const zoomDialog = document.querySelector("#zoom");
  const canUseDialog = typeof HTMLDialogElement === "function";
  const ask = canUseDialog ? createAsker(askDialog).ask : askWithBrowser;

  setupTabs(ask);
  document.querySelectorAll(".group[data-sequential]").forEach((group) => setupSequentialGroup(group));
  document.querySelectorAll(".item").forEach((item) => setupItem(item, ask));

  if (canUseDialog) bindFigureLinks(createZoomViewer(zoomDialog));
}
