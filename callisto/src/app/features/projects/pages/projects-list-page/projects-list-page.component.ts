import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProjectsStore } from '../store/projects.store';
import { DataTableComponent, TableColumn } from 'src/app/shared/ui/molecules/data-table/data-table.component';
import { FilterBarComponent, FilterConfig } from 'src/app/shared/ui/molecules/filter-bar/filter-bar.component';
import { ActionMenuComponent, ActionMenuItem } from 'src/app/shared/ui/molecules/action-menu/action-menu.component';
import { BadgeComponent } from 'src/app/shared/ui/atoms/badge/badge.component';
import { ButtonComponent } from 'src/app/shared/ui/atoms/button/button.component';

@Component({
  selector: 'app-projects-list-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    FilterBarComponent,
    ActionMenuComponent,
    BadgeComponent,
    ButtonComponent,
  ],
  template: `
    <div class="projects-page">
      <header class="page-header">
        <h1>Project Management</h1>
        <div class="header-actions">
          <button
            class="tab-btn"
            [class.active]="viewMode === 'all'"
            (click)="setViewMode('all')"
          >
            All Projects
          </button>
          <button
            class="tab-btn"
            [class.active]="viewMode === 'pending'"
            (click)="setViewMode('pending')"
          >
            Pending Approval
            <span *ngIf="store.pendingCount() > 0" class="badge">
              {{ store.pendingCount() }}
            </span>
          </button>
        </div>
      </header>

      <!-- All Projects View -->
      <ng-container *ngIf="viewMode === 'all'">
        <app-filter-bar
          [filters]="filterConfig"
          (filterChange)="onFilterChange($event)"
        ></app-filter-bar>

        <app-data-table
          [columns]="columns"
          [data]="store.projects()"
          [loading]="store.loading()"
          [page]="store.page()"
          [limit]="store.limit()"
          [total]="store.total()"
          [hasActions]="true"
          (pageChange)="onPageChange($event)"
        >
          <ng-template #cellTemplate let-row let-column="column">
            <ng-container [ngSwitch]="column.key">
              <span *ngSwitchCase="'status'">
                <app-badge
                  [text]="row.status"
                  [variant]="getStatusBadgeVariant(row.status)"
                ></app-badge>
              </span>
              <span *ngSwitchCase="'budget'">
                {{ row.budgetMin | currency }} - {{ row.budgetMax | currency }}
              </span>
              <span *ngSwitchCase="'createdAt'">
                {{ row.createdAt | date:'mediumDate' }}
              </span>
              <span *ngSwitchDefault>{{ row[column.key] }}</span>
            </ng-container>
          </ng-template>

          <ng-template #actionsTemplate let-row>
            <app-action-menu
              [items]="getActionItems(row)"
              (actionSelected)="onAction($event, row)"
            ></app-action-menu>
          </ng-template>
        </app-data-table>
      </ng-container>

      <!-- Pending Approval View -->
      <ng-container *ngIf="viewMode === 'pending'">
        <div *ngIf="store.loading()" class="loading">Loading...</div>
        <div *ngIf="!store.loading() && store.pendingCount() === 0" class="empty">
          No projects pending approval
        </div>
        <div class="pending-list">
          <div
            *ngFor="let project of store.pendingProjects()"
            class="pending-card"
          >
            <div class="project-info">
              <h3>{{ project.title }}</h3>
              <p class="description">{{ project.description | slice:0:150 }}...</p>
              <div class="meta">
                <span>Budget: {{ project.budgetMin | currency }} - {{ project.budgetMax | currency }}</span>
                <span>Created: {{ project.createdAt | date:'mediumDate' }}</span>
              </div>
            </div>
            <div class="project-actions">
              <app-button
                variant="primary"
                size="sm"
                [loading]="store.actionLoading()"
                (clicked)="approveProject(project.id)"
              >
                Approve
              </app-button>
              <app-button
                variant="danger"
                size="sm"
                [loading]="store.actionLoading()"
                (clicked)="openRejectModal(project.id)"
              >
                Reject
              </app-button>
            </div>
          </div>
        </div>
      </ng-container>
    </div>

    <!-- Reject Modal -->
    <div *ngIf="showRejectModal" class="modal-overlay" (click)="closeModal()">
      <div class="modal" (click)="$event.stopPropagation()">
        <h3>Reject Project</h3>
        <p>Please provide a reason for rejection:</p>
        <textarea
          [(ngModel)]="rejectReason"
          placeholder="Enter reason..."
          rows="3"
        ></textarea>
        <div class="modal-actions">
          <button class="btn-cancel" (click)="closeModal()">Cancel</button>
          <button
            class="btn-confirm"
            [disabled]="!rejectReason.trim()"
            (click)="confirmReject()"
          >
            Reject Project
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .projects-page { padding: 1.5rem; }
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .page-header h1 {
      font-size: 1.5rem;
      font-weight: 700;
      margin: 0;
    }
    .header-actions { display: flex; gap: 0.5rem; }
    .tab-btn {
      padding: 0.5rem 1rem;
      border: 1px solid #d1d5db;
      background: white;
      border-radius: 0.375rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .tab-btn.active {
      background: #2563eb;
      color: white;
      border-color: #2563eb;
    }
    .tab-btn .badge {
      background: #dc2626;
      color: white;
      font-size: 0.75rem;
      padding: 0.125rem 0.375rem;
      border-radius: 9999px;
    }
    .loading, .empty {
      text-align: center;
      padding: 2rem;
      color: #6b7280;
    }
    .pending-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .pending-card {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 1rem;
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 0.5rem;
    }
    .project-info h3 {
      margin: 0 0 0.5rem 0;
      font-size: 1rem;
    }
    .description {
      color: #6b7280;
      font-size: 0.875rem;
      margin: 0 0 0.5rem 0;
    }
    .meta {
      display: flex;
      gap: 1rem;
      font-size: 0.75rem;
      color: #9ca3af;
    }
    .project-actions {
      display: flex;
      gap: 0.5rem;
    }
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;
    }
    .modal {
      background: white;
      padding: 1.5rem;
      border-radius: 0.5rem;
      width: 100%;
      max-width: 400px;
    }
    .modal h3 { margin: 0 0 0.5rem 0; }
    .modal textarea {
      width: 100%;
      padding: 0.5rem;
      border: 1px solid #d1d5db;
      border-radius: 0.375rem;
      resize: vertical;
    }
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.5rem;
      margin-top: 1rem;
    }
    .btn-cancel, .btn-confirm {
      padding: 0.5rem 1rem;
      border-radius: 0.375rem;
      cursor: pointer;
    }
    .btn-cancel {
      border: 1px solid #d1d5db;
      background: white;
    }
    .btn-confirm {
      background: #dc2626;
      color: white;
      border: none;
    }
  `],
})
export class ProjectsListPageComponent implements OnInit {
  readonly store = inject(ProjectsStore);
  private route = inject(ActivatedRoute);

  viewMode: 'all' | 'pending' = 'all';
  showRejectModal = false;
  rejectReason = '';
  targetProjectId = '';

  columns: TableColumn[] = [
    { key: 'title', label: 'Title', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'budget', label: 'Budget' },
    { key: 'createdAt', label: 'Created', sortable: true },
  ];

  filterConfig: FilterConfig[] = [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'OPEN', label: 'Open' },
        { value: 'IN_PROGRESS', label: 'In Progress' },
        { value: 'COMPLETED', label: 'Completed' },
        { value: 'CANCELLED', label: 'Cancelled' },
      ],
    },
  ];

  ngOnInit(): void {
    const status = this.route.snapshot.queryParams['status'];
    if (status === 'pending') {
      this.viewMode = 'pending';
      this.store.loadPendingProjects();
    } else {
      this.store.loadProjects({});
    }
  }

  setViewMode(mode: 'all' | 'pending'): void {
    this.viewMode = mode;
    if (mode === 'pending') {
      this.store.loadPendingProjects();
    } else {
      this.store.loadProjects({});
    }
  }

  onFilterChange(filters: Record<string, any>): void {
    this.store.loadProjects(filters);
  }

  onPageChange(event: { page: number; limit: number }): void {
    this.store.setPage(event.page);
    this.store.loadProjects(this.store.filters());
  }

  getActionItems(project: any): ActionMenuItem[] {
    const items: ActionMenuItem[] = [
      { label: 'View Details', icon: '👁️', action: 'view' },
    ];

    if (project.status === 'OPEN' || project.status === 'IN_PROGRESS') {
      items.push({ label: 'Suspend', icon: '⏸️', action: 'suspend', variant: 'danger' });
      items.push({ label: 'Force Close', icon: '🚫', action: 'force-close', variant: 'danger' });
    }

    return items;
  }

  onAction(action: string, project: any): void {
    this.targetProjectId = project.id;
    if (action === 'suspend' || action === 'force-close') {
      // Would show a modal for reason
    }
  }

  approveProject(projectId: string): void {
    this.store.approveProject(projectId);
  }

  openRejectModal(projectId: string): void {
    this.targetProjectId = projectId;
    this.showRejectModal = true;
  }

  confirmReject(): void {
    this.store.rejectProject({
      projectId: this.targetProjectId,
      reason: this.rejectReason,
    });
    this.closeModal();
  }

  closeModal(): void {
    this.showRejectModal = false;
    this.rejectReason = '';
    this.targetProjectId = '';
  }

  getStatusBadgeVariant(status: string): string {
    const map: Record<string, string> = {
      OPEN: 'success',
      IN_PROGRESS: 'blue',
      COMPLETED: 'purple',
      CANCELLED: 'gray',
      PUBLISHED: 'warning',
      ON_HOLD: 'warning',
    };
    return map[status] || 'gray';
  }
}
