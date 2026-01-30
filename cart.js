// ==================== CART MANAGEMENT ====================

let cart = [];

class CartManager {
    constructor() {
        this.cart = [];
        this.loadCart();
    }

    // Load cart from localStorage
    loadCart() {
        const userId = authSystem.currentUser?.id;
        if (userId) {
            const stored = localStorage.getItem(`canteen_cart_${userId}`);
            this.cart = stored ? JSON.parse(stored) : [];
        }
    }

    // Save cart to localStorage
    saveCart() {
        const userId = authSystem.currentUser?.id;
        if (userId) {
            localStorage.setItem(`canteen_cart_${userId}`, JSON.stringify(this.cart));
        }
    }

    // Add item to cart
    addItem(id, name, price, quantity = 1) {
        const existingItem = this.cart.find(item => item.id === id);

        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            this.cart.push({
                id,
                name,
                price,
                quantity,
                addedAt: new Date().toLocaleString()
            });
        }

        this.saveCart();
    }

    // Remove item from cart
    removeItem(id) {
        this.cart = this.cart.filter(item => item.id !== id);
        this.saveCart();
    }

    // Update item quantity
    updateQuantity(id, quantity) {
        const item = this.cart.find(item => item.id === id);
        if (item) {
            item.quantity = Math.max(1, quantity);
            this.saveCart();
        }
    }

    // Get cart total
    getTotal() {
        return this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }

    // Clear cart
    clearCart() {
        this.cart = [];
        this.saveCart();
    }

    // Get cart items
    getItems() {
        return this.cart;
    }

    // Get cart count
    getCount() {
        return this.cart.length;
    }
}

// Initialize cart manager
const cartManager = new CartManager();

// Keep global cart variable in sync
function syncGlobalCart() {
    cart = cartManager.getItems();
}

// ==================== CART UI ====================

const cartBtn = document.getElementById('cartBtn');
const cartSection = document.getElementById('cartSection');
const closeCart = document.getElementById('closeCart');
const cartItems = document.getElementById('cartItems');
const cartTotal = document.getElementById('cartTotal');
const cartBadge = document.getElementById('cartBadge');
const checkoutBtn = document.getElementById('checkoutBtn');

// Event listeners
cartBtn.addEventListener('click', () => {
    cartSection.classList.add('active');
});

closeCart.addEventListener('click', () => {
    cartSection.classList.remove('active');
});

checkoutBtn.addEventListener('click', handleCheckout);

// ==================== CART FUNCTIONS ====================

function addToCart(id, name, price, quantity = 1) {
    const qty = parseInt(quantity) || 1;
    
    if (qty < 1) {
        showNotification('Please enter a valid quantity', 'error');
        return;
    }

    cartManager.addItem(id, name, price, qty);
    updateCartUI();
    showNotification(`✓ Added ${qty}x ${name} to cart!`);
}

function removeFromCart(id) {
    cartManager.removeItem(id);
    updateCartUI();
    showNotification('Item removed from cart');
}

function updateCartUI() {
    syncGlobalCart();
    const items = cartManager.getItems();
    const isEmpty = items.length === 0;

    if (isEmpty) {
        cartItems.innerHTML = '<div class="cart-empty">Your cart is empty</div>';
        cartBadge.style.display = 'none';
    } else {
        cartItems.innerHTML = items.map(item => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-details">
                        ${item.quantity}x <span class="cart-item-price">₹${item.price.toFixed(2)}</span>
                    </div>
                </div>
                <button class="cart-item-remove" data-item-id="${item.id}">Remove</button>
            </div>
        `).join('');

        // Add remove event listeners
        cartItems.querySelectorAll('.cart-item-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.itemId);
                removeFromCart(id);
            });
        });

        cartBadge.textContent = items.length;
        cartBadge.style.display = 'flex';
    }

    // Update total
    const total = cartManager.getTotal();
    cartTotal.textContent = `₹${total.toFixed(2)}`;
}

function handleCheckout() {
    const items = cartManager.getItems();

    if (items.length === 0) {
        showNotification('Your cart is empty!', 'error');
        return;
    }

    const total = cartManager.getTotal();
    const orderDetails = items.map(item => `${item.quantity}x ${item.name}`).join(', ');
    const user = authSystem.getCurrentUser();

    // Show order confirmation
    const confirmMessage = `
            Order Confirmation
            ━━━━━━━━━━━━━━━━━━
            Customer: ${user.name}
            Items: ${orderDetails}
            Total: ₹${total.toFixed(2)}
            ━━━━━━━━━━━━━━━━━━

            Confirm this order?`;

    if (confirm(confirmMessage)) {
        // Send order to Google Sheets
        sendOrder(items, total);

        // Clear cart
        cartManager.clearCart();
        updateCartUI();
        cartSection.classList.remove('active');
        showNotification('✓ Order placed successfully!');
    }
}

async function sendOrder(items, total) {
    try {
        const user = authSystem.getCurrentUser();
        const orderData = {
            userId: user.id,
            userName: user.name,
            userEmail: user.email,
            timestamp: new Date().toLocaleString(),
            items: items.map(item => ({
                name: item.name,
                quantity: item.quantity,
                price: item.price
            })),
            total: total
        };

        // Store order in AdminManager (for analytics)
        if (typeof adminManager !== 'undefined' && adminManager) {
            adminManager.addOrder(orderData);
        } else {
            // Fallback: save directly to localStorage if adminManager not ready
            const orders = JSON.parse(localStorage.getItem('canteen_orders') || '[]');
            orders.push({
                id: Date.now(),
                ...orderData,
                placedAt: new Date().toLocaleString(),
                status: 'completed'
            });
            localStorage.setItem('canteen_orders', JSON.stringify(orders));
        }

        // Store order in UserOrderHistory (for user profile)
        if (typeof userOrderHistory !== 'undefined' && userOrderHistory) {
            userOrderHistory.addUserOrder(orderData);
        }

        // Uncomment when you have your AppScript URL configured
        const response = await fetch(CONFIG.APPS_SCRIPT_URL, {
            method: 'POST',
            body: JSON.stringify({
                action: 'addOrder',
                data: orderData
            })
        });
        console.log('Order sent to sheets:', response);

        console.log('Order data:', orderData);
    } catch (error) {
        console.error('Error sending order:', error);
    }
}

// ==================== UTILITIES ====================

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        bottom: 2rem;
        right: 2rem;
        background: ${type === 'error' ? 'rgba(255, 107, 107, 0.1)' : 'var(--glass-light)'};
        border: 2px solid ${type === 'error' ? '#FF6B6B' : 'var(--primary-color)'};
        border-radius: 8px;
        padding: 1rem 1.5rem;
        color: ${type === 'error' ? '#FF8888' : 'var(--text-primary)'};
        font-weight: 600;
        animation: slideInUp 0.4s ease-out;
        z-index: 300;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideInDown 0.4s ease-out forwards';
        setTimeout(() => notification.remove(), 400);
    }, 2500);
}

// Initialize cart UI on load
document.addEventListener('DOMContentLoaded', () => {
    if (authSystem.isLoggedIn()) {
        cartManager.loadCart();
        updateCartUI();
    }
});