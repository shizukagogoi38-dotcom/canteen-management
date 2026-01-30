// ==================== CONFIGURATION ====================
// Replace these URLs with your actual Google Apps Script deployment IDs

const CONFIG = {
    // Google Apps Script URLs - Replace with your deployment IDs
    APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbw62wfcZTjHYHthJSI8ZNDxMVnpIpJ02ff8bMGPSPibkXKPQ79oQislAt3sAb9asujb/exec',
    
    // API Endpoints (methods in your Apps Script)
    ENDPOINTS: {
        FETCH_MENU: 'getMenu',
        ADD_ITEM: 'addMenuItem',
        ADD_ORDER: 'addOrder',
        GET_USERS: 'getUsers',
        ADD_USER: 'addUser'
    },

    // Sample menu items (used when API fails)
    SAMPLE_MENU: [
        {
            id: 1,
            name: 'Masala Dosa',
            price: 150,
            description: 'Crispy rice crepe with spiced potato filling',
            image: 'https://images.unsplash.com/photo-1668050941674-f55e0e16cba6?w=400&h=300&fit=crop'
        },
        {
            id: 2,
            name: 'Biryani',
            price: 200,
            description: 'Fragrant basmati rice with meat and spices',
            image: 'https://images.unsplash.com/photo-1645112411341-6c4ee32510d8?w=400&h=300&fit=crop'
        },
        {
            id: 3,
            name: 'Idli Sambar',
            price: 80,
            description: 'Steamed rice cakes with lentil soup',
            image: 'https://images.unsplash.com/photo-1645112411341-6c4ee32510d8?w=400&h=300&fit=crop'
        },
        {
            id: 4,
            name: 'Butter Naan',
            price: 60,
            description: 'Soft Indian bread with butter',
            image: 'https://images.unsplash.com/photo-1590080876298-d0b45dd1e0b7?w=400&h=300&fit=crop'
        },
        {
            id: 5,
            name: 'Chicken Tikka',
            price: 180,
            description: 'Grilled marinated chicken pieces',
            image: 'https://images.unsplash.com/photo-1627159108528-5a5ee3c4b208?w=400&h=300&fit=crop'
        },
        {
            id: 6,
            name: 'Veg Fried Rice',
            price: 120,
            description: 'Stir-fried rice with mixed vegetables',
            image: 'https://images.unsplash.com/photo-1603894542802-f3a2795c7cb8?w=400&h=300&fit=crop'
        }
    ]
};