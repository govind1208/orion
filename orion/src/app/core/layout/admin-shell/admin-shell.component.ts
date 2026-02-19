import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { selectUser } from 'src/app/core/state/auth.reducer';
import { AuthActions } from 'src/app/core/state/auth.actions';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="admin-shell">
      <!-- Sidebar -->
      <aside class="sidebar">
        <div class="sidebar-header">
          <h1>🛡️ Admin</h1>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/dashboard" routerLinkActive="active">
            <span class="icon">📊</span>
            Dashboard
          </a>
          <a routerLink="/users" routerLinkActive="active">
            <span class="icon">👥</span>
            Users
          </a>
          <a routerLink="/projects" routerLinkActive="active">
            <span class="icon">📁</span>
            Projects
          </a>
          <a routerLink="/disputes" routerLinkActive="active">
            <span class="icon">⚖️</span>
            Disputes
          </a>
          <a routerLink="/audit-logs" routerLinkActive="active">
            <span class="icon">📜</span>
            Audit Logs
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="user-info" *ngIf="user()">
            <span class="user-email">{{ user()?.email }}</span>
            <span class="user-role">{{ user()?.role }}</span>
          </div>
          <button class="logout-btn" (click)="logout()">
            🚪 Logout
          </button>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="main-content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .admin-shell {
      display: flex;
      min-height: 100vh;
    }
    .sidebar {
      width: 250px;
      background: #1e3a5f;
      color: white;
      display: flex;
      flex-direction: column;
      position: fixed;
      height: 100vh;
    }
    .sidebar-header {
      padding: 1.25rem;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .sidebar-header h1 {
      font-size: 1.25rem;
      margin: 0;
    }
    .sidebar-nav {
      flex: 1;
      padding: 1rem 0;
    }
    .sidebar-nav a {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 1.25rem;
      color: rgba(255,255,255,0.7);
      text-decoration: none;
      transition: all 0.15s;
    }
    .sidebar-nav a:hover {
      background: rgba(255,255,255,0.1);
      color: white;
    }
    .sidebar-nav a.active {
      background: rgba(255,255,255,0.15);
      color: white;
      border-left: 3px solid #60a5fa;
    }
    .sidebar-nav .icon {
      font-size: 1.25rem;
    }
    .sidebar-footer {
      padding: 1rem 1.25rem;
      border-top: 1px solid rgba(255,255,255,0.1);
    }
    .user-info {
      margin-bottom: 0.75rem;
    }
    .user-email {
      display: block;
      font-size: 0.875rem;
      color: white;
    }
    .user-role {
      font-size: 0.75rem;
      color: rgba(255,255,255,0.5);
    }
    .logout-btn {
      width: 100%;
      padding: 0.5rem;
      background: rgba(255,255,255,0.1);
      border: none;
      border-radius: 0.375rem;
      color: white;
      cursor: pointer;
    }
    .logout-btn:hover {
      background: rgba(255,255,255,0.2);
    }
    .main-content {
      flex: 1;
      margin-left: 250px;
      background: #f3f4f6;
      min-height: 100vh;
    }
  `],
})
export class AdminShellComponent {
  private store = inject(Store);

  user = this.store.selectSignal(selectUser);

  logout(): void {
    this.store.dispatch(AuthActions.logout());
  }
}
