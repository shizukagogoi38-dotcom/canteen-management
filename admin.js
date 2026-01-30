// ==================== ADMIN PANEL ====================

class AdminManager {
    constructor() {
        this.menuItems = [];
        this.orders = [];
        this.loadMenuItems();
        this.loadOrders();
    }

    // Load menu items from Google Sheets or localStorage
    loadMenuItems() {
        const stored = localStorage.getItem('canteen_menu');
        this.menuItems = stored ? JSON.parse(stored) : [...CONFIG.SAMPLE_MENU];
        
        // Fetch from Google Sheets in the background
        this.fetchMenuFromSheets();
    }

    // Fetch items from Google Sheets
    async fetchMenuFromSheets() {
        try {
            const response = await fetch(CONFIG.APPS_SCRIPT_URL + '?action=getMenu');
            const data = await response.json();
            
            if (data.success && Array.isArray(data.items) && data.items.length > 0) {
                // Parse and format items from sheets
                const sheetsItems = data.items.map(item => ({
                    id: item.id || Date.now(),
                    name: item.name || item.Item || '',
                    price: parseFloat(item.price || item.Price || 0),
                    description: item.description || item.Description || '',
                    image: item.image || item.Image || 'https://via.placeholder.com/400x300?text=' + (item.name || 'Item'),
                    category: item.category || item.Category || 'General'
                })).filter(item => item.name.trim() !== '');

                if (sheetsItems.length > 0) {
                    this.menuItems = sheetsItems;
                    // Save to localStorage for offline access
                    localStorage.setItem('canteen_menu', JSON.stringify(this.menuItems));
                    console.log('✓ Items loaded from Google Sheets:', this.menuItems.length);
                    
                    // Refresh menu display if already loaded
                    if (document.querySelector('.menu-grid')) {
                        displayMenu(this.menuItems);
                    }
                }
            }
        } catch (error) {
            console.log('Using cached items from localStorage');
        }
    }

    // Save menu items to localStorage
    saveMenuItems() {
        localStorage.setItem('canteen_menu', JSON.stringify(this.menuItems));
    }

    // Load orders from localStorage
    loadOrders() {
        const stored = localStorage.getItem('canteen_orders');
        this.orders = stored ? JSON.parse(stored) : [];
    }

    // Save orders to localStorage
    saveOrders() {
        localStorage.setItem('canteen_orders', JSON.stringify(this.orders));
    }

    // Add new menu item
    addItem(name, price, description, image) {
        const newItem = {
            id: Date.now(),
            name,
            price: parseFloat(price),
            description,
            image,
            addedAt: new Date().toLocaleString(),
            addedBy: authSystem.currentUser?.email
        };

        this.menuItems.push(newItem);
        this.saveMenuItems();
        return newItem;
    }

    // Update menu item
    updateItem(id, name, price, description, image) {
        const item = this.menuItems.find(item => item.id === id);
        if (item) {
            item.name = name;
            item.price = parseFloat(price);
            item.description = description;
            item.image = image;
            item.updatedAt = new Date().toLocaleString();
            this.saveMenuItems();
            return true;
        }
        return false;
    }

    // Remove menu item
    removeItem(id) {
        this.menuItems = this.menuItems.filter(item => item.id !== id);
        this.saveMenuItems();
    }

    // Get all menu items
    getItems() {
        return this.menuItems;
    }

    // Add order tracking
    addOrder(orderData) {
        const order = {
            id: Date.now(),
            ...orderData,
            placedAt: new Date().toLocaleString(),
            status: 'completed'
        };
        this.orders.push(order);
        this.saveOrders();
        return order;
    }

    // Get all orders
    getOrders() {
        return this.orders;
    }

    // Get total revenue
    getTotalRevenue() {
        return this.orders.reduce((sum, order) => sum + order.total, 0);
    }

    // Get total orders count
    getTotalOrdersCount() {
        return this.orders.length;
    }

    // Get orders by user
    getOrdersByUser(userId) {
        return this.orders.filter(order => order.userId === userId);
    }

    // Get total items sold
    getTotalItemsSold() {
        return this.orders.reduce((sum, order) => {
            const itemCount = order.items.reduce((count, item) => count + item.quantity, 0);
            return sum + itemCount;
        }, 0);
    }

    // Get revenue by item
    getRevenueByItem() {
        const revenueMap = {};
        this.orders.forEach(order => {
            order.items.forEach(item => {
                if (!revenueMap[item.name]) {
                    revenueMap[item.name] = { quantity: 0, revenue: 0 };
                }
                revenueMap[item.name].quantity += item.quantity;
                revenueMap[item.name].revenue += item.price * item.quantity;
            });
        });
        return revenueMap;
    }

    // Send item to Google Sheets
    async sendItemToSheets(item) {
        try {
            // Uncomment when you have your AppScript URL configured
            const response = await fetch(CONFIG.APPS_SCRIPT_URL, {
                method: 'POST',
                body: JSON.stringify({
                    action: 'addMenuItem',
                    data: item
                })
            });
            console.log('Menu item saved to sheets:', response);
        } catch (error) {
            console.log('Could not sync to sheets:', error);
        }
    }
}

// Initialize admin manager
const adminManager = new AdminManager();

// Global variables for modal management
let editingItemId = null;
let adminModal, adminForm, adminMessage, adminTabs, adminTabContents;

// ==================== ADMIN UI - INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', function() {
    // Get modal elements
    adminModal = document.getElementById('adminModal');
    adminForm = document.getElementById('adminForm');
    adminMessage = document.getElementById('adminMessage');
    const adminBtn = document.getElementById('adminBtn');
    const closeAdmin = document.getElementById('closeAdmin');
    adminTabs = document.querySelectorAll('.admin-tab-btn');
    adminTabContents = document.querySelectorAll('.admin-tab-content');

    // Setup event listeners
    if (adminBtn) {
        adminBtn.addEventListener('click', openAdminModal);
    }
    
    if (closeAdmin) {
        closeAdmin.addEventListener('click', closeAdminModal);
    }
    
    if (adminForm) {
        adminForm.addEventListener('submit', handleAddOrUpdateItem);
    }

    // Tab switching listeners
    adminTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;
            switchAdminTab(tabName);
        });
    });

    // Close modal on outside click
    if (adminModal) {
        adminModal.addEventListener('click', (e) => {
            if (e.target === adminModal) {
                closeAdminModal();
            }
        });
    }

    // Initialize admin manager
    if (authSystem.isLoggedIn()) {
        adminManager.loadMenuItems();
    }
});

// ==================== ADMIN MODAL FUNCTIONS ====================

function openAdminModal() {
    // Check if user is admin
    if (!authSystem.isAdmin()) {
        showNotification('Only admins can access this!', 'error');
        return;
    }
    adminModal.classList.add('active');
    adminMessage.innerHTML = '';
    switchAdminTab('add-items');
}

function closeAdminModal() {
    adminModal.classList.remove('active');
    adminForm.reset();
    adminMessage.innerHTML = '';
    editingItemId = null;
    const formTitle = document.getElementById('itemFormTitle');
    const submitBtn = document.querySelector('#adminForm button[type="submit"]');
    if (formTitle) formTitle.textContent = 'Add New Item';
    if (submitBtn) submitBtn.textContent = 'Add Item';
}

function switchAdminTab(tabName) {
    // Hide all tabs
    adminTabContents.forEach(content => content.style.display = 'none');
    adminTabs.forEach(btn => btn.classList.remove('active'));

    // Show selected tab
    const selectedTab = document.getElementById(`${tabName}-tab`);
    const selectedBtn = document.querySelector(`[data-tab="${tabName}"]`);
    
    if (selectedTab) selectedTab.style.display = 'block';
    if (selectedBtn) selectedBtn.classList.add('active');

    // Refresh content based on tab
    if (tabName === 'manage-items') {
        displayManageItems();
    } else if (tabName === 'analytics') {
        displayAnalytics();
    }
}

async function handleAddOrUpdateItem(e) {
    e.preventDefault();

    // Validate admin access
    if (!authSystem.isAdmin()) {
        showAdminMessage('Access denied. Admin only!', 'error');
        return;
    }

    const itemData = {
        name: document.getElementById('itemName').value.trim(),
        price: document.getElementById('itemPrice').value,
        description: document.getElementById('itemDesc').value.trim(),
        image: document.getElementById('itemImage').value.trim()
    };

    // Validation
    if (!itemData.name || !itemData.price || !itemData.image) {
        showAdminMessage('Please fill in all required fields!', 'error');
        return;
    }

    if (parseFloat(itemData.price) <= 0) {
        showAdminMessage('Price must be greater than 0!', 'error');
        return;
    }

    try {
        if (editingItemId) {
            // Update existing item
            const success = adminManager.updateItem(
                editingItemId,
                itemData.name,
                itemData.price,
                itemData.description,
                itemData.image
            );
            if (success) {
                showAdminMessage(`✓ Item "${itemData.name}" updated successfully!`, 'success');
                editingItemId = null;
                const formTitle = document.getElementById('itemFormTitle');
                const submitBtn = document.querySelector('#adminForm button[type="submit"]');
                if (formTitle) formTitle.textContent = 'Add New Item';
                if (submitBtn) submitBtn.textContent = 'Add Item';
            }
        } else {
            // Add new item
            const newItem = adminManager.addItem(
                itemData.name,
                itemData.price,
                itemData.description,
                itemData.image
            );
            await adminManager.sendItemToSheets(newItem);
            showAdminMessage(`✓ Item "${itemData.name}" added successfully!`, 'success');
        }

        // Refresh menu display
        loadMenuItems();

        // Reset form
        adminForm.reset();

        // Close modal after delay
        setTimeout(() => {
            closeAdminModal();
        }, 2000);
    } catch (error) {
        showAdminMessage('Error processing item. Please try again.', 'error');
        console.error('Error:', error);
    }
}

function editItem(id) {
    const item = adminManager.getItems().find(i => i.id === id);
    if (!item) return;

    // Populate form with item data
    document.getElementById('itemName').value = item.name;
    document.getElementById('itemPrice').value = item.price;
    document.getElementById('itemDesc').value = item.description || '';
    document.getElementById('itemImage').value = item.image;

    // Update form UI
    editingItemId = id;
    const formTitle = document.getElementById('itemFormTitle');
    const submitBtn = document.querySelector('#adminForm button[type="submit"]');
    if (formTitle) formTitle.textContent = `Edit Item: ${item.name}`;
    if (submitBtn) submitBtn.textContent = 'Update Item';

    // Switch to add-items tab and scroll to form
    switchAdminTab('add-items');
    if (adminForm) {
        adminForm.scrollIntoView({ behavior: 'smooth' });
    }
}

function deleteItem(id) {
    const item = adminManager.getItems().find(i => i.id === id);
    if (!item) return;

    if (confirm(`Are you sure you want to delete "${item.name}"?`)) {
        adminManager.removeItem(id);
        displayManageItems();
        loadMenuItems();
        showNotification(`✓ ${item.name} deleted successfully!`);
    }
}

function showAdminMessage(message, type) {
    if (adminMessage) {
        adminMessage.innerHTML = `<div class="${type}-message">${message}</div>`;
    }
}

// ==================== DISPLAY FUNCTIONS ====================

function displayManageItems() {
    const container = document.getElementById('manage-items-tab');
    const items = adminManager.getItems();

    let content = '<h3>Manage Items</h3>';

    if (items.length === 0) {
        content += '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">No items to manage</p>';
    } else {
        content += '<div class="admin-items-grid">' +
            items.map(item => `
                <div class="admin-item-card">
                    <img src="${item.image}" alt="${item.name}" class="admin-item-image"
                         onerror="this.src='https://via.placeholder.com/200x150?text=${encodeURIComponent(item.name)}'">
                    <div class="admin-item-details">
                        <h4>${item.name}</h4>
                        <p class="admin-item-price">₹${item.price.toFixed(2)}</p>
                        <p class="admin-item-desc">${item.description || 'No description'}</p>
                    </div>
                    <div class="admin-item-actions">
                        <button class="btn btn-small btn-edit" onclick="editItem(${item.id})">✏️ Edit</button>
                        <button class="btn btn-small btn-delete" onclick="deleteItem(${item.id})">🗑️ Delete</button>
                    </div>
                </div>
            `).join('') + '</div>';
    }

    container.innerHTML = content;
}

function displayAnalytics() {
    const container = document.getElementById('analytics-tab');
    
    // Reload orders from localStorage to get latest data
    adminManager.loadOrders();
    const orders = adminManager.getOrders();

    if (orders.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 3rem 2rem; color: var(--text-secondary);">
                <p style="font-size: 1.2rem;">📊 No orders yet</p>
                <p style="margin-top: 1rem; font-size: 0.95rem;">Orders will appear here after customers place them</p>
            </div>
        `;
        return;
    }

    const totalRevenue = adminManager.getTotalRevenue();
    const totalOrders = adminManager.getTotalOrdersCount();
    const totalItemsSold = adminManager.getTotalItemsSold();
    const revenueByItem = adminManager.getRevenueByItem();

    const analyticsHTML = `
        <div class="analytics-stats">
            <div class="stat-card">
                <div class="stat-label">Total Revenue</div>
                <div class="stat-value">₹${totalRevenue.toFixed(2)}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Total Orders</div>
                <div class="stat-value">${totalOrders}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Items Sold</div>
                <div class="stat-value">${totalItemsSold}</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Avg Order Value</div>
                <div class="stat-value">₹${totalOrders > 0 ? (totalRevenue / totalOrders).toFixed(2) : '0'}</div>
            </div>
        </div>

        <div class="analytics-section">
            <h3>💰 Revenue by Item</h3>
            <div class="item-revenue-list">
                ${Object.entries(revenueByItem).length > 0 ? Object.entries(revenueByItem)
                    .sort((a, b) => b[1].revenue - a[1].revenue)
                    .map(([itemName, data]) => `
                        <div class="revenue-item">
                            <div class="revenue-info">
                                <span class="revenue-name">${itemName}</span>
                                <span class="revenue-qty">${data.quantity} sold</span>
                            </div>
                            <span class="revenue-amount">₹${data.revenue.toFixed(2)}</span>
                        </div>
                    `).join('') : '<p style="text-align: center; color: var(--text-secondary); padding: 1rem;">No sales data yet</p>'}
            </div>
        </div>

        <div class="analytics-section">
            <h3>📋 Order Details (Latest 20)</h3>
            <div class="orders-list">
                ${orders
                    .sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt))
                    .slice(0, 20)
                    .map(order => `
                        <div class="order-detail">
                            <div class="order-header">
                                <span class="order-customer">${order.userName}</span>
                                <span class="order-amount">₹${order.total.toFixed(2)}</span>
                            </div>
                            <div class="order-info">
                                <small>📧 ${order.userEmail}</small>
                                <small>🕐 ${order.placedAt || order.timestamp}</small>
                            </div>
                            <div class="order-items">
                                ${order.items.map(item => 
                                    `<small>✓ ${item.quantity}x ${item.name}</small>`
                                ).join(' | ')}
                            </div>
                        </div>
                    `).join('')}
            </div>
        </div>
    `;

    container.innerHTML = analyticsHTML;
}

function showAdminMessage(message, type) {
    if (adminMessage) {
        adminMessage.innerHTML = `<div class="${type}-message">${message}</div>`;
    }
}



// ==================== MENU MANAGEMENT ====================

async function loadMenuItems() {
    const menuGrid = document.getElementById('menuGrid');

    try {
        // Use local storage
        displayMenuItems(adminManager.getItems());
    } catch (error) {
        console.warn('Using local menu data:', error);
        displayMenuItems(adminManager.getItems());
    }
}

function displayMenuItems(items) {
    const menuGrid = document.getElementById('menuGrid');
    menuGrid.innerHTML = '';

    if (items.length === 0) {
        menuGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-secondary);">
                <p>No items available. Admin can add items.</p>
            </div>
        `;
        return;
    }

    items.forEach((item, index) => {
        const itemCard = createItemCard(item);
        menuGrid.appendChild(itemCard);
    });
}

function createItemCard(item) {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
        <img src="${item.image}" alt="${item.name}" class="item-image" 
             onerror="this.src='https://via.placeholder.com/400x300?text=${encodeURIComponent(item.name)}'">
        <h3 class="item-name">${item.name}</h3>
        <p class="item-description">${item.description || 'Delicious item'}</p>
        <div class="item-price">₹${item.price.toFixed(2)}</div>
        <div class="item-actions">
            <input type="number" min="1" value="1" class="qty-input" data-item-id="${item.id}">
            <button class="btn btn-primary btn-small add-to-cart-btn" data-item-id="${item.id}" data-item-name="${item.name}" data-item-price="${item.price}">
                Add
            </button>
        </div>
    `;

    const addBtn = card.querySelector('.add-to-cart-btn');
    addBtn.addEventListener('click', (e) => {
        const qty = parseInt(card.querySelector('.qty-input').value) || 1;
        addToCart(item.id, item.name, item.price, qty);
        card.querySelector('.qty-input').value = 1;
    });

    return card;
}

// Initialize menu on app load
document.addEventListener('DOMContentLoaded', () => {
    if (authSystem.isLoggedIn()) {
        adminManager.loadMenuItems();
    }
});