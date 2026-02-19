import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { UsersStore } from '../store/users.store';
import { DataTableComponent, TableColumn } from 'src/app/shared/ui/molecules/data-table/data-table.component';
import { FilterBarComponent, FilterConfig } from 'src/app/shared/ui/molecules/filter-bar/filter-bar.component';
import { ActionMenuComponent, ActionMenuItem } from 'src/app/shared/ui/molecules/action-menu/action-menu.component';
import { BadgeComponent } from 'src/app/shared/ui/atoms/badge/badge.component';
import { UserRole, UserStatus } from 'src/app/core/enums/user.enum';

@Component({
  selector: 'app-users-list-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    DataTableComponent,
    FilterBarComponent,
    ActionMenuComponent,
    BadgeComponent,
  ],
  template: `
    <div class="users-page">
      <header class="page-header">
        <h1>User Management</h1>
      </header>

      <app-filter-bar
        [filters]="filterConfig"
        (filterChange)="onFilterChange($event)"
      ></app-filter-bar>

      <app-data-table
        [columns]="columns"
        [data]="store.users()"
        [loading]="store.loading()"
        [page]="store.page()"
        [limit]="store.limit()"
        [total]="store.total()"
        [hasActions]="true"
        (pageChange)="onPageChange($event)"
        (rowClick)="onRowClick($event)"
      >
        <ng-template #cellTemplate let-row let-column="column">
          <ng-container [ngSwitch]="column.key">
            <span *ngSwitchCase="'role'">
              <app-badge
                [text]="row.role"
                [variant]="getRoleBadgeVariant(row.role)"
              ></app-badge>
            </span>
            <span *ngSwitchCase="'status'">
              <app-badge
                [text]="row.status"
                [variant]="getStatusBadgeVariant(row.status)"
              ></app-badge>
            </span>
            <span *ngSwitchCase="'emailVerified'">
              {{ row.emailVerified ? '✅' : '❌' }}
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
    </div>

    <!-- Suspend/Lock Modal -->
    <div *ngIf="showReasonModal" class="modal-overlay" (click)="closeModal()">
      <div class="modal" (click)="$event.stopPropagation()">
        <h3>{{ modalAction === 'suspend' ? 'Suspend User' : 'Lock User' }}</h3>
        <p>Please provide a reason:</p>
        <textarea
          [(ngModel)]="actionReason"
          placeholder="Enter reason..."
          rows="3"
        ></textarea>
        <div class="modal-actions">
          <button class="btn-cancel" (click)="closeModal()">Cancel</button>
          <button
            class="btn-confirm"
            [disabled]="!actionReason.trim()"
            (click)="confirmAction()"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .users-page { padding: 1.5rem; }
    .page-header { margin-bottom: 1rem; }
    .page-header h1 {
      font-size: 1.5rem;
      font-weight: 700;
      margin: 0;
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
    .btn-cancel {
      padding: 0.5rem 1rem;
      border: 1px solid #d1d5db;
      background: white;
      border-radius: 0.375rem;
      cursor: pointer;
    }
    .btn-confirm {
      padding: 0.5rem 1rem;
      background: #2563eb;
      color: white;
      border: none;
      border-radius: 0.375rem;
      cursor: pointer;
    }
    .btn-confirm:disabled { opacity: 0.5; cursor: not-allowed; }
  `],
})
export class UsersListPageComponent implements OnInit {
  readonly store = inject(UsersStore);

  columns: TableColumn[] = [
    { key: 'email', label: 'Email', sortable: true },
    { key: 'username', label: 'Username' },
    { key: 'role', label: 'Role', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'emailVerified', label: 'Email Verified' },
    { key: 'createdAt', label: 'Created', sortable: true },
  ];

  filterConfig: FilterConfig[] = [
    { key: 'search', label: 'Search', type: 'search', placeholder: 'Search users...' },
    {
      key: 'role',
      label: 'Role',
      type: 'select',
      options: [
        { value: 'CLIENT', label: 'Client' },
        { value: 'CONTRACTOR', label: 'Contractor' },
        { value: 'ADMIN', label: 'Admin' },
      ],
    },
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'ACTIVE', label: 'Active' },
        { value: 'SUSPENDED', label: 'Suspended' },
        { value: 'LOCKED', label: 'Locked' },
        { value: 'INACTIVE', label: 'Inactive' },
      ],
    },
  ];

  showReasonModal = false;
  modalAction: 'suspend' | 'lock' = 'suspend';
  actionReason = '';
  targetUserId = '';

  ngOnInit(): void {
    this.store.loadUsers({});
  }

  onFilterChange(filters: Record<string, any>): void {
    this.store.loadUsers(filters);
  }

  onPageChange(event: { page: number; limit: number }): void {
    this.store.setPage(event.page);
    this.store.loadUsers(this.store.filters());
  }

  onRowClick(user: any): void {
    // Navigate to user detail (could implement as modal or separate page)
    console.log('View user:', user.id);
  }

  getActionItems(user: any): ActionMenuItem[] {
    const items: ActionMenuItem[] = [
      { label: 'View Details', icon: '👁️', action: 'view' },
    ];

    if (user.status === 'SUSPENDED') {
      items.push({ label: 'Unsuspend', icon: '✅', action: 'unsuspend' });
    } else if (user.status !== 'LOCKED') {
      items.push({ label: 'Suspend', icon: '⏸️', action: 'suspend', variant: 'danger' });
    }

    if (user.status === 'LOCKED') {
      items.push({ label: 'Unlock', icon: '🔓', action: 'unlock' });
    } else if (user.status !== 'SUSPENDED') {
      items.push({ label: 'Lock', icon: '🔒', action: 'lock', variant: 'danger' });
    }

    return items;
  }

  onAction(action: string, user: any): void {
    this.targetUserId = user.id;

    switch (action) {
      case 'view':
        this.store.loadUserDetails(user.id);
        break;
      case 'suspend':
        this.modalAction = 'suspend';
        this.showReasonModal = true;
        break;
      case 'unsuspend':
        this.store.unsuspendUser(user.id);
        break;
      case 'lock':
        this.modalAction = 'lock';
        this.showReasonModal = true;
        break;
      case 'unlock':
        this.store.unlockUser(user.id);
        break;
    }
  }

  confirmAction(): void {
    if (this.modalAction === 'suspend') {
      this.store.suspendUser({ userId: this.targetUserId, reason: this.actionReason });
    } else {
      this.store.lockUser({ userId: this.targetUserId, reason: this.actionReason });
    }
    this.closeModal();
  }

  closeModal(): void {
    this.showReasonModal = false;
    this.actionReason = '';
    this.targetUserId = '';
  }

  getRoleBadgeVariant(role: string): string {
    const map: Record<string, string> = {
      ADMIN: 'purple',
      SUPER_ADMIN: 'purple',
      CLIENT: 'blue',
      CONTRACTOR: 'green',
    };
    return map[role] || 'gray';
  }

  getStatusBadgeVariant(status: string): string {
    const map: Record<string, string> = {
      ACTIVE: 'success',
      SUSPENDED: 'error',
      LOCKED: 'error',
      INACTIVE: 'gray',
      PENDING_VERIFICATION: 'warning',
    };
    return map[status] || 'gray';
  }
}
