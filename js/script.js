/* ==========================================================================
   GLOW & GROW APPLICATION CONTROLLER
   Handles state persistence, UI rendering, event dynamic dispatching
   ========================================================================== */
const CART_STORAGE_KEY = "glow_grow_cart_data";

/* --------------------------------------------------------------------------
   1. LOCALSTORAGE HELPERS & UTILITIES
   -------------------------------------------------------------------------- */
function getCart() {
  const data = localStorage.getItem(CART_STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

function saveCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  updateCartBadge();
}

function formatUGX(amount) {
  return 'UGX ' + Number(amount).toLocaleString('en-US');
}

function updateCartBadge() {
  const cart = getCart();
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const badges = document.querySelectorAll('.cart-badge-count');
  badges.forEach(badge => {
    badge.textContent = totalItems;
  });
}

function showToast(message) {
  const toastEl = document.getElementById('global-toast');
  const toastBody = document.getElementById('global-toast-body');
  if (toastEl && toastBody && typeof bootstrap !== 'undefined') {
    toastBody.textContent = message;
    const toast = new bootstrap.Toast(toastEl);
    toast.show();
  } else {
    alert(message);
  }
}

/* --------------------------------------------------------------------------
   2. CORE CART MANAGEMENT OPERATIONS
   -------------------------------------------------------------------------- */
function addToCart(productId, quantity = 1) {
  const cart = getCart();
  const product = (window.PRODUCTS || []).find(p => p.id === Number(productId));
  if (!product) return;

  const qty = Number(quantity);
  const existingIndex = cart.findIndex(item => item.id === Number(productId));
  if (existingIndex > -1) {
    cart[existingIndex].quantity += qty;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      unit: product.unit,
      quantity: qty
    });
  }

  saveCart(cart);
  showToast(`Added ${qty} x "${product.name}" to your cart!`);
}

function updateCartQuantity(productId, change) {
  let cart = getCart();
  const index = cart.findIndex(item => item.id === Number(productId));
  if (index > -1) {
    cart[index].quantity += change;
    if (cart[index].quantity <= 0) {
      cart.splice(index, 1);
    }
    saveCart(cart);
    if (typeof renderCartPage === 'function') renderCartPage();
  }
}

function removeFromCart(productId) {
  let cart = getCart();
  cart = cart.filter(item => item.id !== Number(productId));
  saveCart(cart);
  if (typeof renderCartPage === 'function') renderCartPage();
  showToast("Item removed from cart.");
}

function clearCart() {
  localStorage.removeItem(CART_STORAGE_KEY);
  updateCartBadge();
}

/* --------------------------------------------------------------------------
   3. UI COMPONENTS TEMPLATE GENERATOR
   -------------------------------------------------------------------------- */
function createProductCardHTML(product) {
  return `
    <div class="col-12 col-sm-6 col-lg-3 d-flex align-items-stretch">
      <div class="product-card w-100">
        <div class="product-img-wrap">
          ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}
          <a href="product.html?id=${product.id}">
            <img src="${product.image}" alt="${product.name}">
          </a>
        </div>
        <div class="product-body">
          <div class="product-category">${product.category}</div>
          <h3 class="product-title">
            <a href="product.html?id=${product.id}">${product.name}</a>
          </h3>
          <div class="product-price">${formatUGX(product.price)} <small class="text-muted fs-6">/ ${product.unit}</small></div>
          <div class="mt-auto">
            <button class="btn btn-gg-primary w-100 btn-add-cart" data-id="${product.id}">
              <i class="bi bi-cart-plus me-1"></i> Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

/* --------------------------------------------------------------------------
   4. PAGE INITIALIZERS
   -------------------------------------------------------------------------- */
// Index / Home Page Initializer
function initHomePage() {
  const grid = document.getElementById('featured-products-grid');
  if (!grid) return;

  const featured = (window.PRODUCTS || []).filter(p => p.featured);
  grid.innerHTML = featured.map(p => createProductCardHTML(p)).join('');

  const newsForm = document.getElementById('newsletter-form');
  if (newsForm) {
    newsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('newsletter-email');
      const feedback = document.getElementById('newsletter-feedback');
      if (emailInput && emailInput.value.trim() !== "") {
        if (feedback) {
          feedback.innerHTML = `<div class="alert alert-success mt-2">Thank you for subscribing! Check your inbox soon.</div>`;
        }
        emailInput.value = "";
      }
    });
  }
}

// Catalog / Shop Page Initializer
function initShopPage() {
  const grid = document.getElementById('shop-products-grid');
  if (!grid) return;

  const searchInput = document.getElementById('product-search');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const sortSelect = document.getElementById('sort-products');
  const countDisplay = document.getElementById('product-count');
  const urlParams = new URLSearchParams(window.location.search);

  let activeCategory = urlParams.get('category') || 'All';
  let currentSearch = '';

  filterBtns.forEach(btn => {
    if (btn.dataset.category === activeCategory) {
      btn.classList.add('active', 'btn-gg-primary');
      btn.classList.remove('btn-gg-outline');
    } else {
      btn.classList.remove('active', 'btn-gg-primary');
      btn.classList.add('btn-gg-outline');
    }
  });

  function filterAndRender() {
    const allProducts = window.PRODUCTS || [];
    let result = [...allProducts];

    if (activeCategory !== 'All') {
      result = result.filter(p => p.category.toLowerCase() === activeCategory.toLowerCase());
    }

    if (currentSearch.trim() !== '') {
      const query = currentSearch.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query)
      );
    }

    const sortVal = sortSelect ? sortSelect.value : 'default';
    if (sortVal === 'price-low') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortVal === 'price-high') {
      result.sort((a, b) => b.price - a.price);
    }

    if (countDisplay) {
      countDisplay.textContent = `Showing ${result.length} of${allProducts.length} products`;
    }

    if (result.length === 0) {
      grid.innerHTML = `
        <div class="col-12 text-center py-5">
          <i class="bi bi-search fs-1 text-muted"></i>
          <h4 class="mt-3">No products match your criteria</h4>
          <p class="text-muted">Try clearing your search query or selecting a different category filter.</p>
        </div>
      `;
    } else {
      grid.innerHTML = result.map(p => createProductCardHTML(p)).join('');
    }
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => {
        b.classList.remove('active', 'btn-gg-primary');
        b.classList.add('btn-gg-outline');
      });
      btn.classList.add('active', 'btn-gg-primary');
      btn.classList.remove('btn-gg-outline');
      activeCategory = btn.dataset.category;
      filterAndRender();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentSearch = e.target.value;
      filterAndRender();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', filterAndRender);
  }

  filterAndRender();
}

// Single Product Details Initializer
function initProductDetailsPage() {
  const detailContainer = document.getElementById('product-detail-container');
  if (!detailContainer) return;

  const products = window.PRODUCTS || [];
  if (products.length === 0) return;

  const urlParams = new URLSearchParams(window.location.search);
  const productId = Number(urlParams.get('id')) || 1;
  const product = products.find(p => p.id === productId) || products[0];

  const detailImg = document.getElementById('detail-image');
  if (detailImg) {
    detailImg.src = product.image;
    detailImg.alt = product.name;
  }

  const categoryEl = document.getElementById('detail-category');
  const nameEl = document.getElementById('detail-name');
  const priceEl = document.getElementById('detail-price');
  const unitEl = document.getElementById('detail-unit');
  const descEl = document.getElementById('detail-description');

  if (categoryEl) categoryEl.textContent = product.category;
  if (nameEl) nameEl.textContent = product.name;
  if (priceEl) priceEl.textContent = formatUGX(product.price);
  if (unitEl) unitEl.textContent = `/ ${product.unit}`;
  if (descEl) descEl.textContent = product.description;

  const badgeEl = document.getElementById('detail-badge');
  if (badgeEl) {
    if (product.badge) {
      badgeEl.textContent = product.badge;
      badgeEl.classList.remove('d-none');
    } else {
      badgeEl.classList.add('d-none');
    }
  }

  const benefitsList = document.getElementById('detail-benefits');
  if (benefitsList && Array.isArray(product.benefits)) {
    benefitsList.innerHTML = product.benefits
      .map(b => `<li><i class="bi bi-check2-circle text-success me-2"></i>${b}</li>`)
      .join('');
  }

  const qtyInput = document.getElementById('qty-input');
  const minusBtn = document.getElementById('qty-minus');
  const plusBtn = document.getElementById('qty-plus');
  const addBtn = document.getElementById('detail-add-btn');

  if (minusBtn && qtyInput) {
    minusBtn.addEventListener('click', () => {
      let val = parseInt(qtyInput.value, 10) || 1;
      if (val > 1) qtyInput.value = val - 1;
    });
  }

  if (plusBtn && qtyInput) {
    plusBtn.addEventListener('click', () => {
      let val = parseInt(qtyInput.value, 10) || 1;
      qtyInput.value = val + 1;
    });
  }

  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const qty = qtyInput ? (parseInt(qtyInput.value, 10) || 1) : 1;
      addToCart(product.id, qty);
    });
  }

  // Related Products Render
  const relatedGrid = document.getElementById('related-products-grid');
  if (relatedGrid) {
    const related = products
      .filter(p => p.category === product.category && p.id !== product.id)
      .slice(0, 4);
    relatedGrid.innerHTML = related.map(p => createProductCardHTML(p)).join('');
  }
}

// Cart Page Initializer
function renderCartPage() {
  const cartContainer = document.getElementById('cart-items-container');
  if (!cartContainer) return;

  const cart = getCart();
  const emptyMsg = document.getElementById('empty-cart-message');
  const cartContent = document.getElementById('cart-content');

  if (cart.length === 0) {
    if (emptyMsg) emptyMsg.classList.remove('d-none');
    if (cartContent) cartContent.classList.add('d-none');
    return;
  }

  if (emptyMsg) emptyMsg.classList.add('d-none');
  if (cartContent) cartContent.classList.remove('d-none');

  cartContainer.innerHTML = cart.map(item => `
    <div class="card mb-3 border-0 shadow-sm">
      <div class="card-body">
        <div class="row align-items-center">
          <div class="col-3 col-md-2">
            <img src="${item.image}" alt="${item.name}" class="img-fluid rounded cart-item-img">
          </div>
          <div class="col-9 col-md-4">
            <h5 class="mb-1 fs-6">${item.name}</h5>
            <small class="text-muted">${item.unit}</small>
            <div class="fw-bold text-success d-md-none mt-1">${formatUGX(item.price)}</div>
          </div>
          <div class="col-6 col-md-3 mt-3 mt-md-0">
            <div class="quantity-control">
              <button type="button" onclick="updateCartQuantity(${item.id}, -1)">-</button>
              <input type="text" value="${item.quantity}" readonly>
              <button type="button" onclick="updateCartQuantity(${item.id}, 1)">+</button>
            </div>
          </div>
          <div class="col-4 col-md-2 text-end d-none d-md-block">
            <div class="fw-bold">${formatUGX(item.price * item.quantity)}</div>
          </div>
          <div class="col-2 col-md-1 text-end">
            <button type="button" onclick="removeFromCart(${item.id})" class="btn btn-sm btn-outline-danger border-0">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const delivery = subtotal > 100000 || subtotal === 0 ? 0 : 10000;
  const total = subtotal + delivery;

  const subtotalEl = document.getElementById('summary-subtotal');
  const deliveryEl = document.getElementById('summary-delivery');
  const totalEl = document.getElementById('summary-total');

  if (subtotalEl) subtotalEl.textContent = formatUGX(subtotal);
  if (deliveryEl) deliveryEl.textContent = delivery === 0 ? "FREE" : formatUGX(delivery);
  if (totalEl) totalEl.textContent = formatUGX(total);
}

// Checkout Page Initializer
function initCheckoutPage() {
  const checkoutItems = document.getElementById('checkout-items');
  if (!checkoutItems) return;

  const cart = getCart();
  if (cart.length === 0) {
    window.location.href = "shop.html";
    return;
  }

  checkoutItems.innerHTML = cart.map(item => `
    <div class="d-flex justify-content-between align-items-center mb-2">
      <div>
        <h6 class="my-0 fs-6">${item.name}</h6>
        <small class="text-muted">Qty: ${item.