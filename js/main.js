"use strict";
let openerButton = null;
const dialog = document.querySelector("#order-dialog");
const form = document.querySelector("#order-form");
const product = document.querySelector("#order-product");
const nameField = document.querySelector("#order-name");
const successMessage = document.querySelector("#success-message");
const closeButton = dialog?.querySelector(".order-dialog__close");

if (product && !dialog) {
  const productNumber = new URLSearchParams(location.search).get("product");
  if ([...product.options].some((option) => option.value === productNumber)) {
    product.value = productNumber;
  }
}

function validateName() {
  const value = nameField.value;
  nameField.setCustomValidity(
    value && value.trim().length < 2 ? "Введите не менее двух символов без учёта пробелов по краям." : "",
  );
}

for (const button of document.querySelectorAll("[data-product]")) {
  button.addEventListener("click", () => {
    form.reset();
    validateName();
    for (const field of form.querySelectorAll("[aria-invalid]")) {
      field.removeAttribute("aria-invalid");
    }
    product.value = button.dataset.product;
    form.hidden = false;
    successMessage.hidden = true;
    openerButton = button;
    dialog.showModal();
    dialog.scrollTop = 0;
    nameField.focus();
  });
}

closeButton?.addEventListener("click", () => dialog.close());

form?.addEventListener(
  "invalid",
  (event) => {
    event.target.setAttribute("aria-invalid", "true");
  },
  true,
);

form?.addEventListener("input", (event) => {
  validateName();
  if (event.target.validity.valid) {
    event.target.removeAttribute("aria-invalid");
  }
});

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  validateName();
  if (!form.reportValidity()) return;

  form.reset();
  form.hidden = true;
  successMessage.hidden = false;
  successMessage.focus();
});
dialog?.addEventListener("close", () => openerButton?.focus());

// Мобильная навигация открывается кнопкой, закрывается также по Escape.
const menu = document.querySelector(".menu");
const nav = document.querySelector(".site-nav");
const wide = window.matchMedia("(min-width: 768px)");
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.hidden = !open && !wide.matches;
}
setMenu(false);
menu.addEventListener("click", () => setMenu(nav.hidden));
wide.addEventListener("change", () => setMenu(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !nav.hidden && !wide.matches) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("header")) setMenu(false);
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("header")) setMenu(false);
});

// Поиск и комбинирование фильтров каталога.
const filters = document.querySelector("#filters");
const normalize = (text) => text.trim().toLowerCase().replaceAll("ё", "е");
if (filters) {
  const cards = document.querySelectorAll(".product-card");
  function apply() {
    const { q, cover, genre, price } = filters.elements;
    const words = normalize(q.value).split(/\s+/);
    document.querySelector("#limit").value = price.value + " ₽";
    let total = 0;
    for (const card of cards) {
      const data = card.dataset;
      const text = normalize(
        card.querySelector("h3").textContent + " " + card.querySelector(".by").textContent,
      );
      card.hidden =
        Number(data.price) > Number(price.value) ||
        (!!genre?.value && genre.value !== data.genre) ||
        (!!cover.value && cover.value !== data.cover) ||
        !words.every((w) => text.includes(w));
      if (!card.hidden) total++;
    }
    document.querySelector(".results").textContent = total
      ? "Найдено книг: " + total
      : "Ничего не найдено. Измените условия или сбросьте фильтры.";
  }
  filters.addEventListener("input", apply);
  filters.addEventListener("reset", () => setTimeout(apply, 0));
  filters.addEventListener("submit", (e) => {
    e.preventDefault();
    apply();
  });
  window.addEventListener("pageshow", apply);
}

// В локальное хранилище записываются только опубликованные отзывы.
const review = document.querySelector("#review");
const scores = document.querySelectorAll("[data-rating]");
const storageKey = "shopproject-kr3-reviews";
let entries = {};
function updateReviews() {
  try {
    entries = JSON.parse(localStorage.getItem(storageKey)) || entries;
  } catch {}
  for (const node of scores) {
    const id = node.dataset.rating;
    const added = entries[id] || [];
    const stars = added.reduce((sum, r) => sum + r.stars, Number(node.dataset.total));
    const avg = (stars / (2 + added.length)).toFixed(1).replace(".", ",");
    node.textContent = (review ? "Отзывы · " : "") + "★ " + avg + " (" + (added.length + 2) + ")";
  }
  if (!review) return;
  const list = document.querySelector("#review-list");
  list.querySelectorAll(".local").forEach((el) => el.remove());
  for (const r of entries[review.dataset.id] || []) {
    const el = document.createElement("article");
    el.className = "local";
    const heading = document.createElement("h3");
    heading.textContent = r.name + " · " + r.stars + " из 5";
    const content = document.createElement("p");
    content.textContent = r.body;
    el.append(heading, content);
    list.prepend(el);
  }
}
review?.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(review);
  const body = data.get("review").trim();
  if (!body) {
    review.elements.review.value = "";
    review.reportValidity();
    return;
  }
  const items = (entries[review.dataset.id] ??= []);
  items.push({ name: data.get("reader").trim(), body, stars: Number(data.get("rating")) });
  try {
    localStorage.setItem(storageKey, JSON.stringify(entries));
  } catch {
    review.querySelector("small").textContent = "Хранилище недоступно. После перезагрузки отзыв исчезнет.";
  }
  updateReviews();
  review.reset();
  const first = document.querySelector("#review-list article");
  first.tabIndex = -1;
  first.focus();
});
window.addEventListener("pageshow", updateReviews);
window.addEventListener("storage", updateReviews);

// На узком экране панель можно свернуть, сохранив применённые условия.
if (filters) {
  const title = document.querySelector("#filters-title");
  const toggle = document.createElement("button");
  const compact = matchMedia("(max-width: 1023px)");
  toggle.type = "button";
  toggle.className = "toggle-filter";
  toggle.setAttribute("aria-controls", "filters");
  function expand(value) {
    toggle.setAttribute("aria-expanded", String(value));
    toggle.textContent = value ? "Скрыть фильтры −" : "Фильтры +";
    filters.hidden = !value;
  }
  function changeLayout() {
    title.replaceChildren(compact.matches ? toggle : "Фильтры");
    expand(!compact.matches);
  }
  toggle.addEventListener("click", () => expand(filters.hidden));
  compact.addEventListener("change", changeLayout);
  changeLayout();
}
