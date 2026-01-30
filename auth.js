// ==================== AUTHENTICATION SYSTEM ====================

class AuthSystem {
    constructor() {
        this.currentUser = null;
        this.users = this.loadUsers();
    }

    // Load users from localStorage
    loadUsers() {
        const stored = localStorage.getItem('canteen_users');
        return stored ? JSON.parse(stored) : [];
    }

    // Save users to localStorage
    saveUsers() {
        localStorage.setItem('canteen_users', JSON.stringify(this.users));
    }

    // Check if email already exists
    emailExists(email) {
        return this.users.some(user => user.email === email);
    }

    // Hash password (simple - use bcrypt in production)
    hashPassword(password) {
        return btoa(password); // Base64 encoding (NOT SECURE - for demo only)
    }

    // Verify password
    verifyPassword(password, hash) {
        return btoa(password) === hash;
    }

    // Signup function
    signup(name, email, password, role = 'student') {
        if (this.emailExists(email)) {
            return { success: false, message: 'Email already registered!' };
        }

        const newUser = {
            id: Date.now(),
            name,
            email,
            password: this.hashPassword(password),
            role,
            createdAt: new Date().toLocaleString()
        };

        this.users.push(newUser);
        this.saveUsers();

        // Also send to Google Sheets if configured
        this.sendUserToSheets(newUser);

        return { success: true, message: 'Account created successfully!', user: newUser };
    }

    // Login function
    login(email, password) {
        const user = this.users.find(u => u.email === email);

        if (!user) {
            return { success: false, message: 'User not found!' };
        }

        if (!this.verifyPassword(password, user.password)) {
            return { success: false, message: 'Incorrect password!' };
        }

        this.currentUser = user;
        localStorage.setItem('canteen_current_user', JSON.stringify(user));

        return { success: true, message: 'Login successful!', user };
    }

    // Logout function
    logout() {
        this.currentUser = null;
        localStorage.removeItem('canteen_current_user');
        return { success: true, message: 'Logged out successfully!' };
    }

    // Restore session
    restoreSession() {
        const stored = localStorage.getItem('canteen_current_user');
        if (stored) {
            this.currentUser = JSON.parse(stored);
            return this.currentUser;
        }
        return null;
    }

    // Send user data to Google Sheets
    async sendUserToSheets(user) {
        try {
            // Uncomment when you have your AppScript URL configured
            const response = await fetch(CONFIG.APPS_SCRIPT_URL, {
                method: 'POST',
                body: JSON.stringify({
                    action: 'addUser',
                    data: user
                })
            });
            console.log('User saved to sheets:', response);
        } catch (error) {
            console.log('Could not sync to sheets:', error);
        }
    }

    getCurrentUser() {
        return this.currentUser;
    }

    isLoggedIn() {
        return this.currentUser !== null;
    }

    isAdmin() {
        return this.currentUser && this.currentUser.role === 'admin';
    }
}

// ==================== INITIALIZATION ====================
const authSystem = new AuthSystem();

// DOM Elements
const authContainer = document.getElementById('authContainer');
const appContainer = document.getElementById('appContainer');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const loginBox = document.getElementById('loginBox');
const signupBox = document.getElementById('signupBox');
const toggleSignup = document.getElementById('toggleSignup');
const toggleLogin = document.getElementById('toggleLogin');
const loginMessage = document.getElementById('loginMessage');
const signupMessage = document.getElementById('signupMessage');
const logoutBtn = document.getElementById('logoutBtn');
const userName = document.getElementById('userName');
const userRole = document.getElementById('userRole');
const adminBtn = document.getElementById('adminBtn');

// ==================== EVENT LISTENERS ====================
toggleSignup.addEventListener('click', (e) => {
    e.preventDefault();
    loginBox.classList.remove('active');
    signupBox.classList.add('active');
});

toggleLogin.addEventListener('click', (e) => {
    e.preventDefault();
    signupBox.classList.remove('active');
    loginBox.classList.add('active');
});

loginForm.addEventListener('submit', handleLogin);
signupForm.addEventListener('submit', handleSignup);
logoutBtn.addEventListener('click', handleLogout);

// ==================== FORM HANDLERS ====================
function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        showAuthMessage('loginMessage', 'Please fill in all fields', 'error');
        return;
    }

    const result = authSystem.login(email, password);

    if (result.success) {
        showAuthMessage('loginMessage', result.message, 'success');
        setTimeout(() => {
            loginForm.reset();
            transitionToApp();
        }, 1500);
    } else {
        showAuthMessage('loginMessage', result.message, 'error');
    }
}

function handleSignup(e) {
    e.preventDefault();

    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const role = document.getElementById('signupRole').value;

    if (!name || !email || !password) {
        showAuthMessage('signupMessage', 'Please fill in all fields', 'error');
        return;
    }

    if (password.length < 6) {
        showAuthMessage('signupMessage', 'Password must be at least 6 characters', 'error');
        return;
    }

    const result = authSystem.signup(name, email, password, role);

    if (result.success) {
        showAuthMessage('signupMessage', result.message, 'success');
        setTimeout(() => {
            authSystem.currentUser = result.user;
            localStorage.setItem('canteen_current_user', JSON.stringify(result.user));
            signupForm.reset();
            transitionToApp();
        }, 1500);
    } else {
        showAuthMessage('signupMessage', result.message, 'error');
    }
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        authSystem.logout();
        cart = [];
        updateCartUI();
        transitionToAuth();
    }
}

// ==================== UI TRANSITIONS ====================
function transitionToApp() {
    authContainer.classList.remove('active');
    appContainer.classList.add('active');
    updateUserDisplay();
    loadMenuItems();
}

function transitionToAuth() {
    appContainer.classList.remove('active');
    authContainer.classList.add('active');
    loginBox.classList.add('active');
    signupBox.classList.remove('active');
    loginForm.reset();
    signupForm.reset();
    loginMessage.innerHTML = '';
    signupMessage.innerHTML = '';
}

function updateUserDisplay() {
    const user = authSystem.getCurrentUser();
    if (user) {
        userName.textContent = `👤 ${user.name}`;
        userRole.textContent = user.role.toUpperCase();

        // Show admin button only for admins
        if (authSystem.isAdmin()) {
            adminBtn.style.display = 'block';
        } else {
            adminBtn.style.display = 'none';
        }
    }
}

function showAuthMessage(elementId, message, type) {
    const element = document.getElementById(elementId);
    element.innerHTML = `<div class="${type}-message">${message}</div>`;
}

// ==================== INITIALIZE ON PAGE LOAD ====================
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is already logged in
    const currentUser = authSystem.restoreSession();
    
    if (currentUser) {
        transitionToApp();
    } else {
        authContainer.classList.add('active');
    }
});