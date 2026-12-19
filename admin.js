const ORDERS_KEY = "glacierAlibaba.orders.v1";
const STATUSES = ["À confirmer", "Acceptée", "En préparation", "Prête", "Terminée"];
const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const ordersList = document.querySelector("#orders-list");
const statusFilter = document.querySelector("#status-filter");

function readOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    if (raw === null) return [];
    const orders = JSON.parse(raw);
    if (!Array.isArray(orders)) throw new TypeError("Le contenu enregistré n'est pas une liste.");
    return orders;
  } catch (error) {
    console.error("Impossible de lire les commandes locales.", error);
    ordersList.replaceChildren();
    const message = document.createElement("p");
    message.className = "orders-error";
    message.textContent = "Les commandes ne peuvent pas être lues dans ce navigateur. Les données enregistrées sont peut-être endommagées.";
    ordersList.append(message);
    return null;
  }
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function updateSummary(orders) {
  document.querySelector("#total-orders").textContent = String(orders.length);
  document.querySelector("#pending-orders").textContent =
    String(orders.filter((order) => order.status === "À confirmer").length);
  document.querySelector("#preparing-orders").textContent =
    String(orders.filter((order) => ["Acceptée", "En préparation", "Prête"].includes(order.status)).length);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Heure non disponible";
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function createOrderCard(order) {
  const card = makeElement("article", "order-card");
  const header = makeElement("div", "order-topline");
  const customerInfo = document.createElement("div");
  customerInfo.append(
    makeElement("h3", "order-customer", order.customer || "Client sans nom"),
    makeElement("span", "order-meta", `Commande ${String(order.id || "").slice(0, 8)} · reçue le ${formatDate(order.createdAt)}`),
  );
  const statusLabel = makeElement("span", "order-meta", `Souhaitée : ${formatDate(order.time)}`);
  header.append(customerInfo, statusLabel);

  const body = makeElement("div", "order-body");
  const itemsSection = document.createElement("div");
  itemsSection.append(makeElement("h4", "order-detail-title", "Dans le cornet"));
  const items = makeElement("ul", "order-items");
  if (Array.isArray(order.items)) {
    order.items.forEach((item) => {
      const lineTotal = (Number(item.unitPrice) * Number(item.quantity)) / 100;
      items.append(makeElement("li", "", `${item.quantity} × ${item.name} — ${euro.format(lineTotal)}`));
    });
  }
  itemsSection.append(items, makeElement("p", "order-total", `Total estimé : ${euro.format(Number(order.total) / 100)}`));

  const detailsSection = document.createElement("div");
  detailsSection.append(makeElement("h4", "order-detail-title", "À organiser"));
  const details = makeElement("ul", "order-details");
  const detailValues = [
    `Service : ${order.service || "Non précisé"}`,
    ...(order.address ? [`Adresse : ${order.address}`] : []),
    `Paiement : ${order.payment || "À confirmer"}`,
    `Téléphone : ${order.phone || "Non précisé"}`,
  ];
  detailValues.forEach((value) => details.append(makeElement("li", "", value)));
  detailsSection.append(details);
  body.append(itemsSection, detailsSection);

  if (order.note) card.append(header, body, makeElement("p", "order-note", `Note du client : ${order.note}`));
  else card.append(header, body);

  const controls = makeElement("div", "order-controls");
  const statusControl = makeElement("label", "status-control", "État");
  const select = makeElement("select", "order-status");
  select.setAttribute("aria-label", `État de la commande de ${order.customer || "ce client"}`);
  STATUSES.forEach((status) => {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = status;
    select.append(option);
  });
  select.value = STATUSES.includes(order.status) ? order.status : STATUSES[0];
  const updateMessage = makeElement("span", "status-message", "");
  select.addEventListener("change", () => updateOrderStatus(order.id, select.value, updateMessage));
  statusControl.append(select);
  controls.append(statusControl, updateMessage);
  card.append(controls);
  return card;
}

function updateOrderStatus(orderId, status, message) {
  const orders = readOrders();
  if (!orders) return;
  const updatedOrders = orders.map((order) => order.id === orderId ? { ...order, status } : order);
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(updatedOrders));
    message.textContent = "État enregistré sur cet appareil.";
    updateSummary(updatedOrders);
  } catch (error) {
    console.error("Impossible d'enregistrer le nouvel état de la commande.", error);
    message.textContent = "Enregistrement impossible. Réessayez.";
  }
}

function renderOrders() {
  const orders = readOrders();
  if (!orders) return;
  updateSummary(orders);
  ordersList.replaceChildren();
  const selectedStatus = statusFilter.value;
  const visibleOrders = selectedStatus === "Toutes"
    ? orders
    : orders.filter((order) => order.status === selectedStatus);

  if (visibleOrders.length === 0) {
    const message = selectedStatus === "Toutes"
      ? "Votre carnet est encore tout neuf. Les commandes enregistrées depuis la boutique apparaîtront ici."
      : `Aucune commande avec l'état « ${selectedStatus} ».`;
    ordersList.append(makeElement("p", "orders-empty", message));
    return;
  }
  visibleOrders.forEach((order) => ordersList.append(createOrderCard(order)));
}

document.querySelector("#refresh-orders").addEventListener("click", renderOrders);
statusFilter.addEventListener("change", renderOrders);
window.addEventListener("storage", (event) => {
  if (event.key === ORDERS_KEY) renderOrders();
});
renderOrders();
