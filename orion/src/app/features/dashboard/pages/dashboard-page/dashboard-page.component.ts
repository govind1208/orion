import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DashboardStore } from '../store/dashboard.store';
import { StatCardComponent } from 'src/app/shared/ui/molecules/stat-card/stat-card.component';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterModule, StatCardComponent],
  template: `
    <div class="dashboard">
      <header class="dashboard-header">
        <h1>Dashboard</h1>
        <p class="subtitle">Welcome to WorkExplorerr Admin</p>
      </header>

      <!-- Loading State -->
      <div *ngIf="store.loading()" class="loading">
        <span class="spinner"></span>
        Loading dashboard...
      </div>

      <!-- Error State -->
      <div *ngIf="store.error()" class="error">
        {{ store.error() }}
        <button (click)="store.loadDashboard()">Retry</button>
      </div>

      <!-- Stats Grid -->
      <div *ngIf="store.hasData()" class="stats-grid">
        <app-stat-card
          label="Total Users"
          [value]="store.stats()?.users?.total || 0"
          icon="👥"
          variant="blue"
          [subtext]="'New this month: ' + (store.stats()?.users?.newThisMonth || 0)"
        ></app-stat-card>

        <app-stat-card
          label="Clients"
          [value]="store.stats()?.users?.clients || 0"
          icon="💼"
          variant="green"
        ></app-stat-card>

        <app-stat-card
          label="Contractors"
          [value]="store.stats()?.users?.contractors || 0"
          icon="🛠️"
          variant="purple"
        ></app-stat-card>

        <app-stat-card
          label="Total Projects"
          [value]="store.stats()?.projects?.total || 0"
          icon="📁"
          variant="blue"
        ></app-stat-card>

        <app-stat-card
          label="Active Projects"
          [value]="store.stats()?.projects?.active || 0"
          icon="🔄"
          variant="green"
        ></app-stat-card>

        <app-stat-card
          label="Pending Approval"
          [value]="store.stats()?.projects?.pendingApproval || 0"
          icon="⏳"
          variant="orange"
        ></app-stat-card>

        <app-stat-card
          label="Open Disputes"
          [value]="store.stats()?.disputes?.open || 0"
          icon="⚠️"
          variant="red"
        ></app-stat-card>

        <app-stat-card
          label="Escalated Disputes"
          [value]="store.stats()?.disputes?.escalated || 0"
          icon="🚨"
          variant="red"
        ></app-stat-card>
      </div>

      <!-- Quick Actions -->
      <section class="quick-actions">
        <h2>Quick Actions</h2>
        <div class="actions-grid">
          <a routerLink="/projects" [queryParams]="{status: 'pending'}" class="action-card">
            <span class="icon">📋</span>
            <span>Review Pending Projects</span>
            <span class="badge" *ngIf="store.pendingApproval() > 0">
              {{ store.pendingApproval() }}
            </span>
          </a>
          <a routerLink="/disputes" [queryParams]="{status: 'open'}" class="action-card">
            <span class="icon">⚖️</span>
            <span>Handle Open Disputes</span>
            <span class="badge" *ngIf="store.openDisputes() > 0">
              {{ store.openDisputes() }}
            </span>
          </a>
          <a routerLink="/users" class="action-card">
            <span class="icon">👤</span>
            <span>Manage Users</span>
          </a>
          <a routerLink="/audit-logs" class="action-card">
            <span class="icon">📜</span>
            <span>View Audit Logs</span>
          </a>
        </div>
      </section>

      <!-- Recent Activity -->
      <section class="recent-activity">
        <h2>Recent Activity</h2>
        <div class="activity-list">
          <div
            *ngFor="let activity of store.recentActivity()"
            class="activity-item"
          >
            <span class="activity-icon">
              {{ activity.type === 'USER_REGISTERED' ? '👤' : '📁' }}
            </span>
            <div class="activity-content">
              <p>{{ activity.description }}</p>
              <span class="activity-time">
                {{ activity.createdAt | date:'short' }}
              </span>
            </div>
          </div>
          <p *ngIf="store.recentActivity().length === 0" class="no-activity">
            No recent activity
          </p>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .dashboard { padding: 1.5rem; }
    .dashboard-header {
      margin-bottom: 1.5rem;
    }
    .dashboard-header h1 {
      font-size: 1.5rem;
      font-weight: 700;
      color: #111827;
      margin: 0;
    }
    .subtitle {
      color: #6b7280;
      margin-top: 0.25rem;
    }
    .loading, .error {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 2rem;
      color: #6b7280;
    }
    .error { color: #dc2626; }
    .spinner {
      width: 1.5rem;
      height: 1.5rem;
      border: 2px solid #e5e7eb;
      border-top-color: #2563eb;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }
    .quick-actions, .recent-activity {
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 0.5rem;
      padding: 1.25rem;
      margin-bottom: 1.5rem;
    }
    .quick-actions h2, .recent-activity h2 {
      font-size: 1rem;
      font-weight: 600;
      margin: 0 0 1rem 0;
    }
    .actions-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 0.75rem;
    }
    .action-card {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      background: #f9fafb;
      border-radius: 0.375rem;
      text-decoration: none;
      color: #374151;
      transition: background 0.15s;
    }
    .action-card:hover { background: #f3f4f6; }
    .action-card .icon { font-size: 1.25rem; }
    .action-card .badge {
      margin-left: auto;
      background: #dc2626;
      color: white;
      font-size: 0.75rem;
      padding: 0.125rem 0.5rem;
      border-radius: 9999px;
    }
    .activity-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .activity-item {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 0.5rem;
      border-radius: 0.375rem;
    }
    .activity-item:hover { background: #f9fafb; }
    .activity-icon { font-size: 1.25rem; }
    .activity-content p { margin: 0; font-size: 0.875rem; }
    .activity-time {
      font-size: 0.75rem;
      color: #9ca3af;
    }
    .no-activity {
      text-align: center;
      color: #9ca3af;
      padding: 1rem;
    }
  `],
})
export class DashboardPageComponent implements OnInit {
  readonly store = inject(DashboardStore);

  ngOnInit(): void {
    this.store.loadDashboard();
    this.store.loadRecentActivity(10);
  }
}
