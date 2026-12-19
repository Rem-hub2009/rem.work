const products = {
  fraise: { name: "Fraise des bois", price: 350 },
  chocolat: { name: "Chocolat intense", price: 380 },
  citron: { name: "Citron givré", price: 350 },
  vanille: { name: "Vanille de Madagascar", price: 350 },
  pistache: { name: "Pistache grillée", price: 400 },
  framboise: { name: "Framboise glacée", price: 380 },
};

const CART_KEY = "glacierAlibaba.cart.v1";
const ORDERS_KEY = "glacierAlibaba.orders.v1";
const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const cartDialog = document.querySelector("#cart-dialog");
const checkoutDialog = document.querySelector("#checkout-dialog");
const cartItems = document.querySelector("#cart-items");
const toast = document.querySelector("#toast");
let cart = readStore(CART_KEY, {});
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3600);
}

function readStore(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (stored === null) return fallback;
    return JSON.parse(stored);
  } catch (error) {
    console.error(`Impossible de lire les données locales « ${key} ».`, error);
    showToast("Impossible de lire vos données enregistrées sur cet appareil.");
    return null;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Impossible d'enregistrer les données locales « ${key} ».`, error);
    showToast("Enregistrement impossible sur cet appareil. Vérifiez l'espace disponible ou les réglages du navigateur.");
    return false;
  }
}

function safeCart(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(([id, quantity]) =>
      Object.hasOwn(products, id) && Number.isInteger(quantity) && quantity > 0 && quantity < 100,
    ),
  );
}

function cartSize() {
  return Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
}

function cartTotal() {
  return Object.entries(cart).reduce(
    (sum, [id, quantity]) => sum + products[id].price * quantity,
    0,
  );
}

function updateCart() {
  document.querySelector("#cart-count").textContent = String(cartSize());
  document.querySelector("#cart-total").textContent = euro.format(cartTotal() / 100);
  document.querySelector("#start-checkout").disabled = cartSize() === 0;
  cartItems.replaceChildren();

  if (cartSize() === 0) {
    const empty = document.createElement("p");
    empty.className = "cart-empty";
    empty.textContent = "Votre panier attend sa première boule de glace.";
    cartItems.append(empty);
    return;
  }

  for (const [id, quantity] of Object.entries(cart)) {
    const product = products[id];
    const row = document.createElement("div");
    row.className = "cart-row";

    const name = document.createElement("span");
    name.className = "cart-row-name";
    name.textContent = product.name;

    const price = document.createElement("span");
    price.className = "cart-row-price";
    price.textContent = euro.format((product.price * quantity) / 100);

    const controls = document.createElement("div");
    controls.className = "quantity-control";
    controls.setAttribute("aria-label", `Quantité de ${product.name}`);

    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", `Retirer une portion de ${product.name}`);
    minus.addEventListener("click", () => changeQuantity(id, -1));

    const quantityText = document.createElement("span");
    quantityText.textContent = String(quantity);

    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", `Ajouter une portion de ${product.name}`);
    plus.addEventListener("click", () => changeQuantity(id, 1));

    controls.append(minus, quantityText, plus);
    row.append(name, price, controls);
    cartItems.append(row);
  }
}

function changeQuantity(id, difference) {
  const next = (cart[id] || 0) + difference;
  if (next >= 100) {
    showToast("La quantité maximale pour un parfum est de 99.");
    return;
  }
  const updatedCart = { ...cart };
  if (next > 0) updatedCart[id] = next;
  else delete updatedCart[id];
  if (!writeStore(CART_KEY, updatedCart)) return;
  cart = updatedCart;
  updateCart();
}

document.querySelectorAll(".add-button").forEach((button) => {
  button.addEventListener("click", () => {
    const id = button.dataset.product;
    if (!Object.hasOwn(products, id)) {
      showToast("Ce parfum n'est pas disponible pour le moment.");
      return;
    }
    if ((cart[id] || 0) >= 99) {
      showToast("La quantité maximale pour un parfum est de 99.");
      return;
    }
    const updatedCart = { ...cart, [id]: (cart[id] || 0) + 1 };
    if (!writeStore(CART_KEY, updatedCart)) return;
    cart = updatedCart;
    updateCart();
    showToast(`${products[id].name} ajouté au panier.`);
  });
});

document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => {
    const selectedFilter = button.dataset.filter;
    document.querySelectorAll(".filter-button").forEach((filter) => {
      const isSelected = filter === button;
      filter.classList.toggle("is-active", isSelected);
      filter.setAttribute("aria-pressed", String(isSelected));
    });
    document.querySelectorAll(".flavour-card").forEach((card) => {
      card.hidden = selectedFilter !== "tous" && card.dataset.category !== selectedFilter;
    });
  });
});

document.querySelector("#open-cart").addEventListener("click", () => {
  updateCart();
  cartDialog.showModal();
});

document.querySelector("#start-checkout").addEventListener("click", () => {
  cartDialog.close();
  checkoutDialog.showModal();
});

document.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => document.getElementById(button.dataset.closeDialog).close());
});

for (const dialog of [cartDialog, checkoutDialog]) {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

const deliveryFields = document.querySelector("#delivery-fields");
const deliveryAddress = document.querySelector("#delivery-address");

document.querySelectorAll('input[name="service"]').forEach((input) => {
  input.addEventListener("change", () => {
    const isDelivery = input.checked && input.value === "Livraison";
    if (isDelivery) {
      deliveryFields.hidden = false;
      deliveryAddress.required = true;
    } else if (input.checked) {
      deliveryAddress.required = false;
      deliveryAddress.value = "";
      deliveryFields.hidden = true;
    }
  });
});

function localDateTimeValue(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

const orderTime = document.querySelector("#order-time");
orderTime.min = localDateTimeValue(new Date());

document.querySelector("#checkout-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const errorMessage = document.querySelector("#checkout-error");
  errorMessage.hidden = true;

  if (cartSize() === 0) {
    errorMessage.textContent = "Votre panier est vide. Ajoutez un parfum avant de commander.";
    errorMessage.hidden = false;
    return;
  }

  const form = event.currentTarget;
  const formData = new FormData(form);
  const requestedTime = new Date(String(formData.get("time")));
  if (Number.isNaN(requestedTime.getTime()) || requestedTime <= new Date()) {
    errorMessage.textContent = "Choisissez une heure souhaitée située dans le futur.";
    errorMessage.hidden = false;
    return;
  }

  const order = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    customer: String(formData.get("name")).trim(),
    phone: String(formData.get("phone")).trim(),
    service: String(formData.get("service")),
    address: String(formData.get("address") || "").trim(),
    time: requestedTime.toISOString(),
    payment: String(formData.get("payment")),
    note: String(formData.get("note") || "").trim(),
    items: Object.entries(cart).map(([id, quantity]) => ({
      id,
      name: products[id].name,
      quantity,
      unitPrice: products[id].price,
    })),
    total: cartTotal(),
    status: "À confirmer",
  };

  const orders = readStore(ORDERS_KEY, []);
  if (!Array.isArray(orders)) {
    errorMessage.textContent = "La liste des commandes enregistrées est illisible. Rien n'a été envoyé.";
    errorMessage.hidden = false;
    return;
  }
  if (!writeStore(ORDERS_KEY, [order, ...orders])) {
    errorMessage.textContent = "La commande n'a pas pu être enregistrée. Réessayez ou contactez la boutique.";
    errorMessage.hidden = false;
    return;
  }

  cart = {};
  const cartWasCleared = writeStore(CART_KEY, cart);
  updateCart();
  form.reset();
  deliveryAddress.required = false;
  deliveryFields.hidden = true;
  orderTime.min = localDateTimeValue(new Date());
  checkoutDialog.close();
  showToast(cartWasCleared
    ? "Demande enregistrée sur cet appareil. Le glacier doit confirmer votre commande."
    : "Commande enregistrée, mais le panier n'a pas pu être effacé. Vérifiez-le avant une nouvelle demande.");
});

cart = safeCart(cart);
updateCart();
