import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { AdminUser } from '../services/admin-auth.service';

export const AuthActions = createActionGroup({
  source: 'Auth',
  events: {
    // Login
    Login: props<{ email: string; password: string }>(),
    'Login Success': props<{
      user: AdminUser;
      authMethod: 'password' | '2fa';
    }>(),
    'Login Failure': props<{ error: string }>(),

    // Logout
    Logout: emptyProps(),
    'Logout Success': emptyProps(),
    'Logout Failure': props<{ error: string }>(),

    // Session restoration
    'Auth Restoration Success': props<{
      user: AdminUser;
      authMethod: 'password' | '2fa';
    }>(),
    'Auth Restoration Failure': emptyProps(),

    // Clear error
    'Clear Error': emptyProps(),
  },
});
