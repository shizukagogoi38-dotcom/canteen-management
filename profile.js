// ==================== USER PROFILE SYSTEM ====================

class UserOrderHistory {
    constructor() {
        this.orders = {};
        this.loadOrders();
    }

    // Load orders for current user
    loadOrders() {
        const userId = authSystem.currentUser?.id;
        if (userId) {
            const stored = localStorage.getItem(`user_orders_${userId}`);
            this.orders[userId] = stored ? JSON.parse(stored) : [];
        }
    }

    // Save order for user
    addUserOrder(orderData) {
        const userId = authSystem.currentUser?.id;
        if (userId) {
            if (!this.orders[userId]) {
                this.orders[userId] = [];
            }
            const order = {
                id: Date.now(),
                ...orderData,
                placedAt: new Date().toLocaleString(),
                status: 'completed'
            };
            this.orders[userId].push(order);
            localStorage.setItem(`user_orders_${userId}`, JSON.stringify(this.orders[userId]));
            return order;
        }
    }

    // Get user orders
    getUserOrders() {
        const userId = authSystem.currentUser?.id;
        return userId ? (this.orders[userId] || []) : [];
    }

    // Get order by ID
    getOrderById(orderId) {
        const orders = this.getUserOrders();
        return orders.find(order => order.id === orderId);
    }
}

// Initialize user order history
const userOrderHistory = new UserOrderHistory();

// ==================== PROFILE UI ====================

document.addEventListener('DOMContentLoaded', function() {
    const profileBtn = document.getElementById('profileBtn');
    const profileModal = document.getElementById('profileModal');
    const closeProfile = document.getElementById('closeProfile');
    const profileTabs = document.querySelectorAll('.profile-tab-btn');
    const profileTabContents = document.querySelectorAll('.profile-tab-content');

    if (profileBtn) {
        profileBtn.addEventListener('click', openProfileModal);
    }

    if (closeProfile) {
        closeProfile.addEventListener('click', closeProfileModal);
    }

    // Profile tab switching
    profileTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;
            switchProfileTab(tabName);
        });
    });

    // Close modal on outside click
    if (profileModal) {
        profileModal.addEventListener('click', (e) => {
            if (e.target === profileModal) {
                closeProfileModal();
            }
        });
    }
});

// ==================== PROFILE FUNCTIONS ====================

function openProfileModal() {
    const profileModal = document.getElementById('profileModal');
    if (!authSystem.isLoggedIn()) {
        showNotification('Please login to view your profile', 'error');
        return;
    }
    profileModal.classList.add('active');
    switchProfileTab('my-orders');
    displayUserOrders();
    displayUserInfo();
}

function closeProfileModal() {
    const profileModal = document.getElementById('profileModal');
    profileModal.classList.remove('active');
}

function switchProfileTab(tabName) {
    const profileTabs = document.querySelectorAll('.profile-tab-btn');
    const profileTabContents = document.querySelectorAll('.profile-tab-content');

    // Hide all tabs
    profileTabContents.forEach(content => {
        content.style.display = 'none';
        content.classList.remove('active');
    });
    profileTabs.forEach(btn => btn.classList.remove('active'));

    // Show selected tab
    const selectedTab = document.getElementById(`${tabName}-tab`);
    const selectedBtn = document.querySelector(`[data-tab="${tabName}"]`);

    if (selectedTab) {
        selectedTab.style.display = 'block';
        selectedTab.classList.add('active');
    }
    if (selectedBtn) selectedBtn.classList.add('active');

    // Refresh content
    if (tabName === 'my-orders') {
        displayUserOrders();
    } else if (tabName === 'my-info') {
        displayUserInfo();
    }
}

function displayUserOrders() {
    const container = document.getElementById('userOrdersList');
    const orders = userOrderHistory.getUserOrders();

    if (orders.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 3rem 2rem; color: var(--text-secondary);">
                <p style="font-size: 1.2rem;">📦 No orders yet</p>
                <p style="margin-top: 1rem; font-size: 0.95rem;">Start ordering delicious food from our canteen!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = orders
        .sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt))
        .map(order => `
            <div class="order-card">
                <div class="order-card-header">
                    <div>
                        <h4>Order #${order.id}</h4>
                        <small>📅 ${order.placedAt}</small>
                    </div>
                    <div class="order-card-amount">₹${order.total.toFixed(2)}</div>
                </div>
                <div class="order-card-items">
                    ${order.items.map(item => `
                        <div class="order-item">
                            <span>${item.quantity}x ${item.name}</span>
                            <span class="order-item-price">₹${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="order-card-footer">
                    <span class="order-status">✓ ${order.status || 'Completed'}</span>
                    <button class="btn btn-small btn-download" onclick="downloadReceipt(${order.id})">📥 Download Receipt</button>
                </div>
            </div>
        `).join('');
}

function displayUserInfo() {
    const user = authSystem.getCurrentUser();
    if (!user) return;

    document.getElementById('profileName').textContent = user.name || '-';
    document.getElementById('profileEmail').textContent = user.email || '-';
    document.getElementById('profileRole').textContent = user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : '-';
    document.getElementById('profileJoined').textContent = user.createdAt || new Date().toLocaleDateString();
}

function downloadReceipt(orderId) {
    const order = userOrderHistory.getOrderById(orderId);
    if (!order) {
        showNotification('Order not found', 'error');
        return;
    }

    const user = authSystem.getCurrentUser();
    const receiptContent = generateReceipt(order, user);
    
    // Create and download receipt as text file
    const element = document.createElement('a');
    const blob = new Blob([receiptContent], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(blob);
    element.download = `receipt_${order.id}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    
    showNotification('📥 Receipt downloaded successfully!', 'success');
}

function generateReceipt(order, user) {
    const line = '='.repeat(60);
    const receipt = `
${line}
                    JIST CANTEEN RECEIPT
${line}

Order ID:           #${order.id}
Order Date:         ${order.placedAt}

Customer Details:
Name:               ${user.name}
Email:              ${user.email}

${line}
ITEMS ORDERED:
${line}
${order.items.map((item, index) => `
${index + 1}. ${item.name}
   Quantity:        ${item.quantity}
   Price:           ₹${item.price.toFixed(2)} x ${item.quantity}
   Subtotal:        ₹${(item.price * item.quantity).toFixed(2)}
`).join('')}

${line}
TOTAL AMOUNT:       ₹${order.total.toFixed(2)}
${line}

Status:             ✓ ${order.status || 'Completed'}

Thank you for ordering from JIST Canteen!
Please keep this receipt for your records.

${line}
Generated on: ${new Date().toLocaleString()}
${line}
    `;
    return receipt;
}
