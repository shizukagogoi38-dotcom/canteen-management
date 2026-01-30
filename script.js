// ==================== MAIN APPLICATION SCRIPT ====================

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Canteen Management System Initialized');
    
    // Check if user is logged in
    const currentUser = authSystem.restoreSession();
    
    if (currentUser) {
        transitionToApp();
    }

    // Initialize mobile menu
    initializeMobileMenu();
});

// ==================== MOBILE MENU FUNCTIONALITY ====================

function initializeMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileMenuClose = document.getElementById('mobileMenuClose');
    const mobileProfileBtn = document.getElementById('mobileProfileBtn');
    const mobileCartBtn = document.getElementById('mobileCartBtn');
    const mobileItemsBtn = document.getElementById('mobileItemsBtn');
    const mobileAddItemsBtn = document.getElementById('mobileAddItemsBtn');
    const mobileManageItemsBtn = document.getElementById('mobileManageItemsBtn');
    const mobileAnalyticsBtn = document.getElementById('mobileAnalyticsBtn');
    const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');

    // Open menu
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', openMobileMenu);
    }

    // Close menu
    if (mobileMenuClose) {
        mobileMenuClose.addEventListener('click', closeMobileMenu);
    }

    // Close menu when clicking outside
    if (mobileMenu) {
        mobileMenu.addEventListener('click', (e) => {
            if (e.target === mobileMenu) {
                closeMobileMenu();
            }
        });
    }

    // Menu item actions
    if (mobileProfileBtn) {
        mobileProfileBtn.addEventListener('click', () => {
            closeMobileMenu();
            openProfileModal();
        });
    }

    if (mobileCartBtn) {
        mobileCartBtn.addEventListener('click', () => {
            closeMobileMenu();
            document.getElementById('cartBtn').click();
        });
    }

    if (mobileItemsBtn) {
        mobileItemsBtn.addEventListener('click', () => {
            closeMobileMenu();
            document.querySelector('.menu-grid')?.scrollIntoView({ behavior: 'smooth' });
        });
    }

    // Admin menu items
    if (mobileAddItemsBtn) {
        mobileAddItemsBtn.addEventListener('click', () => {
            closeMobileMenu();
            openAdminModal();
            switchAdminTab('add-items');
        });
    }

    if (mobileManageItemsBtn) {
        mobileManageItemsBtn.addEventListener('click', () => {
            closeMobileMenu();
            openAdminModal();
            switchAdminTab('manage-items');
        });
    }

    if (mobileAnalyticsBtn) {
        mobileAnalyticsBtn.addEventListener('click', () => {
            closeMobileMenu();
            openAdminModal();
            switchAdminTab('analytics');
        });
    }

    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', () => {
            closeMobileMenu();
            handleLogout();
        });
    }
}

function openMobileMenu() {
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileUserName = document.getElementById('mobileUserName');
    const mobileUserRole = document.getElementById('mobileUserRole');
    const mobileAddItemsBtn = document.getElementById('mobileAddItemsBtn');
    const mobileManageItemsBtn = document.getElementById('mobileManageItemsBtn');
    const mobileAnalyticsBtn = document.getElementById('mobileAnalyticsBtn');
    const adminDivider = document.getElementById('adminDivider');
    
    if (mobileMenu) {
        mobileMenu.classList.add('active');
        
        // Update user info in menu
        const user = authSystem.getCurrentUser();
        if (user) {
            if (mobileUserName) mobileUserName.textContent = user.name || 'User';
            if (mobileUserRole) mobileUserRole.textContent = user.role || 'User';
        }

        // Show/hide admin buttons
        const isAdmin = user?.role === 'admin';
        if (mobileAddItemsBtn) mobileAddItemsBtn.style.display = isAdmin ? 'flex' : 'none';
        if (mobileManageItemsBtn) mobileManageItemsBtn.style.display = isAdmin ? 'flex' : 'none';
        if (mobileAnalyticsBtn) mobileAnalyticsBtn.style.display = isAdmin ? 'flex' : 'none';
        if (adminDivider) adminDivider.style.display = isAdmin ? 'block' : 'none';

        // Prevent body scroll
        document.body.style.overflow = 'hidden';
    }
}

function closeMobileMenu() {
    const mobileMenu = document.getElementById('mobileMenu');
    if (mobileMenu) {
        mobileMenu.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

function handleLogout() {
    authSystem.logout();
    location.reload();
}