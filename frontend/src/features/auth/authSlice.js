import { createSlice } from '@reduxjs/toolkit';
import { setAuthToken } from '../../app/api';

const TOKEN_KEY = 'judybox_token';
const USER_KEY = 'judybox_user';

function readStored() {
  for (const store of [localStorage, sessionStorage]) {
    const token = store.getItem(TOKEN_KEY);
    const rawUser = store.getItem(USER_KEY);
    if (!token || !rawUser) {
      continue;
    }
    try {
      return { token, user: JSON.parse(rawUser) };
    } catch {
      store.removeItem(TOKEN_KEY);
      store.removeItem(USER_KEY);
    }
  }
  return { token: null, user: null };
}

function clearStored() {
  for (const store of [localStorage, sessionStorage]) {
    store.removeItem(TOKEN_KEY);
    store.removeItem(USER_KEY);
  }
}

const stored = readStored();
if (stored.token) {
  setAuthToken(stored.token);
}

const authSlice = createSlice({
  name: 'auth',
  initialState: stored,
  reducers: {
    sessionStarted(state, action) {
      state.token = action.payload.token;
      state.user = action.payload.user;
    },
    sessionCleared(state) {
      state.token = null;
      state.user = null;
    },
  },
});

const { sessionStarted, sessionCleared } = authSlice.actions;

export const login = (payload, remember = true) => (dispatch) => {
  const session = { token: payload.token, user: payload.user };
  clearStored();
  const store = remember ? localStorage : sessionStorage;
  store.setItem(TOKEN_KEY, session.token);
  store.setItem(USER_KEY, JSON.stringify(session.user));
  setAuthToken(session.token);
  dispatch(sessionStarted(session));
};

export const logout = () => (dispatch) => {
  clearStored();
  setAuthToken(null);
  dispatch(sessionCleared());
};

export const updateSessionUser = (user) => (dispatch, getState) => {
  const token = getState().auth.token;
  for (const store of [localStorage, sessionStorage]) {
    if (store.getItem(TOKEN_KEY)) {
      store.setItem(USER_KEY, JSON.stringify(user));
    }
  }
  dispatch(sessionStarted({ token, user }));
};

export const selectUser = (state) => state.auth.user;
export const selectToken = (state) => state.auth.token;

export default authSlice.reducer;
