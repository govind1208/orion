import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { AuthActions } from 'src/app/core/state/auth.actions';
import { selectLoading, selectError } from 'src/app/core/state/auth.reducer';
import { ButtonComponent } from 'src/app/shared/ui/atoms/button/button.component';
import { InputComponent } from 'src/app/shared/ui/atoms/input/input.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonComponent, InputComponent],
  template: `
    <div class="login-container">
      <div class="login-card">
        <div class="logo">
          <h1>🛡️ WorkExplorerr</h1>
          <p>Admin Dashboard</p>
        </div>

        <form (ngSubmit)="onSubmit()" class="login-form">
          <div *ngIf="error()" class="error-message">
            {{ error() }}
          </div>

          <app-input
            label="Email"
            type="email"
            [(ngModel)]="email"
            name="email"
            placeholder="admin@workexplorerr.com"
            required
          ></app-input>

          <app-input
            label="Password"
            type="password"
            [(ngModel)]="password"
            name="password"
            placeholder="Enter your password"
            required
          ></app-input>

          <app-button
            type="submit"
            [loading]="loading()"
            [disabled]="!email || !password"
            [fullWidth]="true"
          >
            Sign In
          </app-button>
        </form>

        <p class="security-notice">
          🔒 This area is restricted to authorized administrators only.
        </p>
      </div>
    </div>
  `,
  styles: [`
    .login-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #1e3a5f 0%, #0f172a 100%);
      padding: 1rem;
    }
    .login-card {
      background: white;
      border-radius: 0.75rem;
      padding: 2rem;
      width: 100%;
      max-width: 400px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2);
    }
    .logo {
      text-align: center;
      margin-bottom: 2rem;
    }
    .logo h1 {
      font-size: 1.5rem;
      margin: 0;
      color: #1e3a5f;
    }
    .logo p {
      color: #6b7280;
      margin: 0.25rem 0 0 0;
    }
    .login-form {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .error-message {
      background: #fee2e2;
      color: #991b1b;
      padding: 0.75rem;
      border-radius: 0.375rem;
      font-size: 0.875rem;
    }
    .security-notice {
      text-align: center;
      font-size: 0.75rem;
      color: #9ca3af;
      margin-top: 1.5rem;
    }
  `],
})
export class LoginPageComponent {
  private store = inject(Store);

  email = '';
  password = '';

  loading = this.store.selectSignal(selectLoading);
  error = this.store.selectSignal(selectError);

  onSubmit(): void {
    if (this.email && this.password) {
      this.store.dispatch(
        AuthActions.login({ email: this.email, password: this.password })
      );
    }
  }
}
