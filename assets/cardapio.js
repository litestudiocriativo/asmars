(() => {
  const ENDPOINT =
    "https://script.google.com/macros/s/AKfycbwcvUC_Ma_sYy6Nbn3i6CHvSabbHFOxTVLmuPlM29OXBNwuZ5M-vIwRV3Fe698_MmQK/exec";
  const STORAGE_KEY = "asmars-menu-v1";
  const FRESH_MS = 60 * 1000;

  const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const formatPrice = (price) => (price === null ? "Consulte" : currency.format(price));

  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const renderItem = (item) => {
    const top = element("div", "menu-item-top");
    const dots = element("span", "menu-dots");
    dots.setAttribute("aria-hidden", "true");
    top.append(element("h4", "", item.name), dots, element("strong", "", formatPrice(item.price)));
    const node = element("div", "menu-item");
    node.append(top);
    if (item.description) node.append(element("p", "", item.description));
    return node;
  };

  const renderSections = (items) => {
    document.querySelectorAll(".menu-section").forEach((section) => {
      const category = section.querySelector("h3").textContent.trim();
      const products = items.filter((item) => item.category === category);
      section.hidden = !products.length;
      document.querySelector(`.menu-jump a[href="#${section.id}"]`).hidden = !products.length;
      section.querySelector(".menu-items").replaceChildren(...products.map(renderItem));
    });
  };

  const renderHighlights = (items) => {
    const byCode = new Map(items.map((item) => [item.code, item]));
    document.querySelectorAll("[data-product]").forEach((node) => {
      const item = byCode.get(node.dataset.product);
      node.hidden = !item;
      if (!item) return;
      const name = node.querySelector("[data-name]");
      if (name) name.textContent = item.name;
      node.querySelector("[data-price]").textContent = formatPrice(item.price);
      const unit = node.querySelector("[data-unit]");
      if (unit) unit.hidden = item.price === null;
    });
  };

  const renderStructuredData = (items) => {
    const script = document.querySelector("script[data-menu-schema]");
    if (!script) return;
    const menu = JSON.parse(script.textContent);
    const categories = [...new Set(items.map((item) => item.category))];
    menu.hasMenuSection = categories.map((category) => ({
      "@type": "MenuSection",
      name: category,
      hasMenuItem: items
        .filter((item) => item.category === category)
        .map(({ name, description, price }) => ({
          "@type": "MenuItem",
          name,
          ...(description && { description }),
          ...(price !== null && { offers: { "@type": "Offer", priceCurrency: "BRL", price: price.toFixed(2) } }),
        })),
    }));
    script.textContent = JSON.stringify(menu);
  };

  const render = (items) => {
    renderSections(items);
    renderHighlights(items);
    renderStructuredData(items);
  };

  const readStored = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch {
      return null;
    }
  };

  const store = (items) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, savedAt: Date.now() }));
    } catch {}
  };

  const refresh = async (stored) => {
    const response = await fetch(ENDPOINT);
    const { items } = await response.json();
    // An empty answer is a broken sheet, not an empty shop: keep the prices already on the page.
    if (!Array.isArray(items) || !items.length) return;
    store(items);
    if (JSON.stringify(items) !== JSON.stringify(stored?.items)) render(items);
  };

  const stored = readStored();
  if (stored?.items?.length) render(stored.items);
  if (!stored || Date.now() - stored.savedAt > FRESH_MS) refresh(stored).catch(() => {});
})();
