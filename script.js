/*
  SweetScoops Ice Cream Shop
  Simple JS using localStorage for:
  - users (register/login)
  - cart items
  - last order for invoice
*/

// =========================
// Shared utility functions
// =========================

// ---- USERS / AUTH ----
function getUsers() {
  const data = localStorage.getItem('users');
  return data ? JSON.parse(data) : [];
}

function saveUsers(users) {
  localStorage.setItem('users', JSON.stringify(users));
}

// ---- CART ----
function getCart() {
  const data = localStorage.getItem('cartItems');
  return data ? JSON.parse(data) : [];
}

function saveCart(cart) {
  localStorage.setItem('cartItems', JSON.stringify(cart));
}

// Add product to cart (called from index.html buttons)
function addToCart(id, name, price) {
  let cart = getCart();
  const found = cart.find(item => item.id === id);
  if (found) {
    found.quantity += 1;
  } else {
    cart.push({ id, name, price, quantity: 1 });
  }
  saveCart(cart);
  alert(name + ' added to cart!');
}

// Calculate totals with discount and tax
function calculateCartTotals(cart) {
  let subtotal = 0;
  cart.forEach(item => {
    subtotal += item.price * item.quantity;
  });

  // Very simple rule: 10% discount if subtotal >= 3000
  let discount = 0;
  if (subtotal >= 3000) {
    discount = subtotal * 0.10;
  }

  const taxable = subtotal - discount;
  const taxRate = 0.15;
  const tax = taxable * taxRate;
  const total = taxable + tax;

  return { subtotal, discount, tax, total };
}

// =========================
// CART PAGE RENDERING
// =========================
function renderCartTable() {
  const tbody = document.getElementById('cart-items');
  if (!tbody) return; // not on this page

  const cart = getCart();
  tbody.innerHTML = '';

  if (cart.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4">Your cart is empty.</td></tr>';
    document.getElementById('cart-subtotal').textContent = '0.00';
    document.getElementById('cart-discount').textContent = '0.00';
    document.getElementById('cart-tax').textContent = '0.00';
    document.getElementById('cart-total').textContent = '0.00';
    return;
  }

  // Build rows
  cart.forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${item.name}</td>
      <td>${item.price.toFixed(2)}</td>
      <td>
        <button class="btn btn-secondary qty-btn" data-action="dec" data-id="${item.id}" type="button">-</button>
        <span style="margin:0 8px;">${item.quantity}</span>
        <button class="btn btn-secondary qty-btn" data-action="inc" data-id="${item.id}" type="button">+</button>
      </td>
      <td>${(item.price * item.quantity).toFixed(2)}</td>
    `;
    tbody.appendChild(tr);
  });

  // Totals
  const totals = calculateCartTotals(cart);
  document.getElementById('cart-subtotal').textContent = totals.subtotal.toFixed(2);
  document.getElementById('cart-discount').textContent = totals.discount.toFixed(2);
  document.getElementById('cart-tax').textContent = totals.tax.toFixed(2);
  document.getElementById('cart-total').textContent = totals.total.toFixed(2);

  // Quantity buttons (event delegation)
  tbody.onclick = function (e) {
    if (!e.target.classList.contains('qty-btn')) return;
    const id = e.target.getAttribute('data-id');
    const action = e.target.getAttribute('data-action');
    let cart = getCart();
    const item = cart.find(i => i.id === id);
    if (!item) return;

    if (action === 'inc') {
      item.quantity += 1;
    } else if (action === 'dec') {
      item.quantity -= 1;
      if (item.quantity <= 0) {
        cart = cart.filter(i => i.id !== id);
      }
    }
    saveCart(cart);
    renderCartTable();
  };
}

// =========================
// CHECKOUT PAGE
// =========================
function setupCheckoutPage() {
  const tbody = document.getElementById('checkout-items');
  if (!tbody) return; // not on this page

  // Render summary table
  function renderCheckout() {
    const cart = getCart();
    tbody.innerHTML = '';

    if (cart.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4">Your cart is empty.</td></tr>';
      document.getElementById('checkout-subtotal').textContent = '0.00';
      document.getElementById('checkout-discount').textContent = '0.00';
      document.getElementById('checkout-tax').textContent = '0.00';
      document.getElementById('checkout-total').textContent = '0.00';
      return;
    }

    cart.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.name}</td>
        <td>${item.price.toFixed(2)}</td>
        <td>${item.quantity}</td>
        <td>${(item.price * item.quantity).toFixed(2)}</td>
      `;
      tbody.appendChild(tr);
    });

    const totals = calculateCartTotals(cart);
    document.getElementById('checkout-subtotal').textContent = totals.subtotal.toFixed(2);
    document.getElementById('checkout-discount').textContent = totals.discount.toFixed(2);
    document.getElementById('checkout-tax').textContent = totals.tax.toFixed(2);
    document.getElementById('checkout-total').textContent = totals.total.toFixed(2);
  }

  renderCheckout();

  // Buttons
  const btnClearAll = document.getElementById('btn-clear-all');
  const btnCancel = document.getElementById('btn-cancel');
  const btnClose = document.getElementById('btn-close');
  const btnConfirm = document.getElementById('btn-confirm');
  const btnCheckout = document.getElementById('btn-checkout');

  if (btnClearAll) {
    btnClearAll.addEventListener('click', function () {
      saveCart([]);
      document.getElementById('shipping-form').reset();
      renderCheckout();
      alert('Cart and form cleared.');
    });
  }

  if (btnCancel) {
    btnCancel.addEventListener('click', function () {
      window.location.href = 'cart.html';
    });
  }

  if (btnClose) {
    btnClose.addEventListener('click', function () {
      window.location.href = 'index.html';
    });
  }

  // Core order confirmation / checkout logic
  function confirmOrder() {
    const cart = getCart();
    if (cart.length === 0) {
      alert('Your cart is empty.');
      return;
    }

    const name = document.getElementById('ship-name').value.trim();
    const address = document.getElementById('ship-address').value.trim();
    const phone = document.getElementById('ship-phone').value.trim();
    const amountPaid = parseFloat(document.getElementById('amount-paid').value);

    if (!name || !address || !phone || isNaN(amountPaid)) {
      alert('Please fill in all shipping details and amount being paid.');
      return;
    }

    const totals = calculateCartTotals(cart);
    if (amountPaid < totals.total) {
      alert('Amount paid is less than the total cost.');
      return;
    }

    const change = amountPaid - totals.total;

    // Save order in localStorage so invoice.html can read it
    const order = {
      date: new Date().toLocaleString(),
      items: cart,
      totals,
      shipping: { name, address, phone },
      amountPaid,
      change
    };

    localStorage.setItem('lastOrder', JSON.stringify(order));
    saveCart([]); // clear cart after order
    window.location.href = 'invoice.html';
  }

  if (btnConfirm) {
    btnConfirm.addEventListener('click', confirmOrder);
  }

  // "Check Out" also uses the same logic as Confirm
  if (btnCheckout) {
    btnCheckout.addEventListener('click', confirmOrder);
  }
}

// =========================
// INVOICE PAGE
// =========================
function setupInvoicePage() {
  const tbody = document.getElementById('invoice-items');
  if (!tbody) return; // not on this page

  const data = localStorage.getItem('lastOrder');
  if (!data) {
    tbody.innerHTML = '<tr><td colspan="4">No recent order found.</td></tr>';
    const msg = document.getElementById('invoice-message');
    if (msg) {
      msg.textContent = 'Please complete a checkout to generate an invoice.';
    }
    return;
  }

  const order = JSON.parse(data);

  // Basic details
  document.getElementById('inv-date').textContent = order.date;
  document.getElementById('inv-number').textContent = 'INV-' + Date.now();
  document.getElementById('inv-customer').textContent = order.shipping.name;
  document.getElementById('inv-address').textContent = order.shipping.address;
  document.getElementById('inv-phone').textContent = order.shipping.phone;

  // Items
  tbody.innerHTML = '';
  order.items.forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${item.name}</td>
      <td>${item.price.toFixed(2)}</td>
      <td>${item.quantity}</td>
      <td>${(item.price * item.quantity).toFixed(2)}</td>
    `;
    tbody.appendChild(tr);
  });

  // Totals
  document.getElementById('invoice-subtotal').textContent =
    order.totals.subtotal.toFixed(2);
  document.getElementById('invoice-discount').textContent =
    order.totals.discount.toFixed(2);
  document.getElementById('invoice-tax').textContent =
    order.totals.tax.toFixed(2);
  document.getElementById('invoice-total').textContent =
    order.totals.total.toFixed(2);
  document.getElementById('invoice-paid').textContent =
    order.amountPaid.toFixed(2);
  document.getElementById('invoice-change').textContent =
    order.change.toFixed(2);

  const msg = document.getElementById('invoice-message');
  if (msg) {
    msg.textContent = 'Thank you for ordering from SweetScoops Ice Cream Shop!';
  }
}

// =========================
// AUTH FORMS (REGISTER / LOGIN)
// =========================
function setupAuthForms() {
  const regForm = document.getElementById('register-form');
  const loginForm = document.getElementById('login-form');

  // Registration
  if (regForm) {
    regForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const fullName = document.getElementById('reg-fullname').value.trim();
      const dob = document.getElementById('reg-dob').value;
      const email = document.getElementById('reg-email').value.trim();
      const username = document.getElementById('reg-username').value.trim();
      const password = document.getElementById('reg-password').value;

      if (!fullName || !dob || !email || !username || !password) {
        alert('Please fill in all fields.');
        return;
      }

      const users = getUsers();
      const exists = users.find(u => u.username === username);
      if (exists) {
        alert('Username already exists. Please choose another.');
        return;
      }

      users.push({ fullName, dob, email, username, password });
      saveUsers(users);
      alert('Registration successful. You can now log in.');
      window.location.href = 'login.html';
    });
  }

  // Login
  if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const username = document.getElementById('login-username').value.trim();
      const password = document.getElementById('login-password').value;

      const users = getUsers();
      const user = users.find(
        u => u.username === username && u.password === password
      );

      if (!user) {
        alert('Invalid username or password.');
        return;
      }

      localStorage.setItem('currentUser', JSON.stringify(user));
      alert('Login successful. Welcome ' + user.fullName + '!');
      window.location.href = 'index.html';
    });
  }
}

// =========================
// INITIALIZER
// =========================
document.addEventListener('DOMContentLoaded', function () {
  // Cart page
  renderCartTable();

  // Checkout page
  setupCheckoutPage();

  // Invoice page
  setupInvoicePage();

  // Register / Login pages
  setupAuthForms();

  // Extra: clear cart from Cart page button
  const clearBtn = document.getElementById('cart-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      saveCart([]);
      renderCartTable();
    });
  }
});
