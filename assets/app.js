"use strict";

const STORAGE_KEY = "meu-controle-financeiro:transactions:v1";
const form = document.querySelector("#entry-form");
const typeInput = document.querySelector("#type");
const list = document.querySelector("#transaction-list");
const searchInput = document.querySelector("#search");
const formMessage = document.querySelector("#form-message");
const filterButtons = document.querySelectorAll(".filter-button");
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
let activeFilter = "all";
let transactions = [];
let storageReady = true;

const parseTransactions = (value) => {
  if (!Array.isArray(value)) throw new Error("Os dados salvos não estão no formato esperado.");
  return value.filter((item) =>
    item &&
    typeof item.id === "string" &&
    typeof item.description === "string" &&
    typeof item.category === "string" &&
    (item.type === "income" || item.type === "expense") &&
    Number.isSafeInteger(item.amountCents) &&
    item.amountCents > 0 &&
    typeof item.date === "string" &&
    !Number.isNaN(Date.parse(`${item.date}T00:00:00`))
  );
};

const showMessage = (message, isError = false) => {
  formMessage.textContent = message;
  formMessage.classList.toggle("error", isError);
};

const localDateValue = () => {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const saveTransactions = (nextTransactions) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTransactions));
    transactions = nextTransactions;
    return true;
  } catch {
    showMessage("Não foi possível salvar neste navegador. Verifique as permissões e o espaço disponível.", true);
    return false;
  }
};

const currentMonthTransactions = () => {
  const now = new Date();
  return transactions.filter((item) => {
    const date = new Date(`${item.date}T00:00:00`);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  });
};

const updateSummary = () => {
  const monthItems = currentMonthTransactions();
  const income = monthItems.reduce((sum, item) => sum + (item.type === "income" ? item.amountCents : 0), 0);
  const expenses = monthItems.reduce((sum, item) => sum + (item.type === "expense" ? item.amountCents : 0), 0);
  document.querySelector("#monthly-balance").textContent = currency.format((income - expenses) / 100);
  document.querySelector("#monthly-income").textContent = currency.format(income / 100);
  document.querySelector("#monthly-expenses").textContent = currency.format(expenses / 100);
  document.querySelector("#current-month").textContent = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric"
  }).format(new Date());
};

const createEmptyState = (title, description) => {
  const state = document.createElement("div");
  state.className = "empty-state";
  const icon = document.createElement("span");
  icon.className = "empty-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "＋";
  const heading = document.createElement("strong");
  heading.textContent = title;
  const copy = document.createElement("p");
  copy.textContent = description;
  state.append(icon, heading, copy);
  return state;
};

const renderTransactions = () => {
  const query = searchInput.value.trim().toLocaleLowerCase("pt-BR");
  const filtered = transactions
    .filter((item) => activeFilter === "all" || item.type === activeFilter)
    .filter((item) => `${item.description} ${item.category} ${item.date}`.toLocaleLowerCase("pt-BR").includes(query))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  list.replaceChildren();
  if (filtered.length === 0) {
    const hasTransactions = transactions.length > 0;
    list.append(createEmptyState(
      hasTransactions ? "Nenhum lançamento encontrado" : "Tudo começa por aqui",
      hasTransactions ? "Ajuste a busca ou escolha outro filtro." : "Adicione seu primeiro lançamento para acompanhar o mês."
    ));
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach((item) => {
    const row = document.createElement("article");
    row.className = "transaction";
    const icon = document.createElement("span");
    icon.className = `transaction-icon ${item.type}`;
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = item.type === "income" ? "↗" : "↘";

    const info = document.createElement("div");
    info.className = "transaction-info";
    const description = document.createElement("strong");
    description.textContent = item.description;
    const meta = document.createElement("span");
    meta.textContent = `${item.category} · ${new Intl.DateTimeFormat("pt-BR").format(new Date(`${item.date}T00:00:00`))}`;
    info.append(description, meta);

    const side = document.createElement("div");
    side.className = "transaction-side";
    const amount = document.createElement("span");
    amount.className = `transaction-amount ${item.type}`;
    amount.textContent = `${item.type === "income" ? "+" : "−"} ${currency.format(item.amountCents / 100)}`;
    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.dataset.removeId = item.id;
    remove.setAttribute("aria-label", `Excluir lançamento: ${item.description}`);
    remove.title = "Excluir lançamento";
    remove.textContent = "×";
    side.append(amount, remove);
    row.append(icon, info, side);
    fragment.append(row);
  });
  list.append(fragment);
};

const refresh = () => {
  updateSummary();
  renderTransactions();
};

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved !== null) transactions = parseTransactions(JSON.parse(saved));
} catch {
  storageReady = false;
  form.querySelectorAll("input, select, button").forEach((control) => { control.disabled = true; });
  showMessage("Não foi possível ler os dados deste navegador. Os lançamentos não foram alterados.", true);
}

document.querySelector("#date").value = localDateValue();
refresh();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!storageReady) return;
  const data = new FormData(form);
  const amount = Number(data.get("amount"));
  const amountCents = Math.round(amount * 100);
  if (!Number.isFinite(amount) || amountCents < 1 || !Number.isSafeInteger(amountCents)) {
    showMessage("Informe um valor válido maior que zero.", true);
    return;
  }

  const transaction = {
    id: crypto.randomUUID(),
    description: String(data.get("description")).trim(),
    type: String(data.get("type")),
    category: String(data.get("category")),
    amountCents,
    date: String(data.get("date")),
    createdAt: Date.now()
  };
  if (!transaction.description || !["income", "expense"].includes(transaction.type)) {
    showMessage("Confira a descrição e o tipo do lançamento.", true);
    return;
  }

  if (saveTransactions([...transactions, transaction])) {
    form.reset();
    typeInput.dispatchEvent(new Event("change"));
    document.querySelector("#date").value = localDateValue();
    showMessage("Lançamento adicionado.");
    refresh();
  }
});

typeInput.addEventListener("change", () => {
  const selectedCategory = document.querySelector("#category");
  const categories = typeInput.value === "income"
    ? ["Salário", "Renda extra", "Investimentos", "Outros"]
    : ["Moradia", "Alimentação", "Transporte", "Saúde", "Lazer", "Educação", "Contas", "Outros"];
  selectedCategory.replaceChildren(...categories.map((category) => new Option(category, category)));
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((filter) => filter.setAttribute("aria-pressed", String(filter === button)));
    renderTransactions();
  });
});

searchInput.addEventListener("input", renderTransactions);

list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-id]");
  if (!button || !storageReady) return;
  const remaining = transactions.filter((item) => item.id !== button.dataset.removeId);
  if (remaining.length !== transactions.length && saveTransactions(remaining)) {
    showMessage("Lançamento excluído.");
    refresh();
  }
});
