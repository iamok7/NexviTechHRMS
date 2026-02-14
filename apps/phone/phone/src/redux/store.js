import { configureStore } from '@reduxjs/toolkit';

// Placeholder reducer
const initialUserState = {
    token: null,
    isAuthenticated: false,
    userInfo: null,
};

const userReducer = (state = initialUserState, action) => {
    switch (action.type) {
        case 'SET_USER':
            return {
                ...state,
                isAuthenticated: true,
                userInfo: action.payload,
            };
        case 'LOGOUT':
            return initialUserState;
        default:
            return state;
    }
};

const store = configureStore({
    reducer: {
        user: userReducer,
    },
});

export default store;
