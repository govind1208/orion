import { createFeature, createReducer, createSelector, on } from '@ngrx/store';
import { AdminUser } from '../services/admin-auth.service';
import { AuthActions } from './auth.actions';

export interface AuthState {
  user: AdminUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  authMethod: 'password' | '2fa' | null;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  loading: false,
  error: null,
  authMethod: null,
};

export const authFeature = createFeature({
  name: 'auth',
  reducer: createReducer(
    initialState,
    // Login
    on(AuthActions.login, (state) => ({
      ...state,
      loading: true,
      error: null,
    })),
    on(AuthActions.loginSuccess, (state, { user, authMethod }) => ({
      ...state,
      user,
      isAuthenticated: true,
      loading: false,
      authMethod,
      error: null,
    })),
    on(AuthActions.loginFailure, (state, { error }) => ({
      ...state,
      loading: false,
      error,
    })),

    // Logout
    on(AuthActions.logout, (state) => ({
      ...state,
      loading: true,
    })),
    on(AuthActions.logoutSuccess, () => initialState),
    on(AuthActions.logoutFailure, (state, { error }) => ({
      ...state,
      loading: false,
      error,
    })),

    // Session restoration
    on(AuthActions.authRestorationSuccess, (state, { user, authMethod }) => ({
      ...state,
      user,
      isAuthenticated: true,
      authMethod,
      loading: false,
    })),
    on(AuthActions.authRestorationFailure, () => initialState),

    // Clear error
    on(AuthActions.clearError, (state) => ({
      ...state,
      error: null,
    }))
  ),
});

// Selectors
export const {
  selectUser,
  selectIsAuthenticated,
  selectLoading,
  selectError,
  selectAuthMethod,
} = authFeature;

export const selectIsAdmin = createSelector(
  selectUser,
  (user) => user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'
);

export const selectIsSuperAdmin = createSelector(
  selectUser,
  (user) => user?.role === 'SUPER_ADMIN'
);

export const selectUserRole = createSelector(selectUser, (user) => user?.role);
