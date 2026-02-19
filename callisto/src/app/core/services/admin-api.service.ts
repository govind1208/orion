import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ConfigService } from 'src/app/config/config.service';
import { UserRole, UserStatus } from 'src/app/core/enums/user.enum';

// ========== Dashboard Types ==========
export interface DashboardStats {
  users: {
    total: number;
    clients: number;
    contractors: number;
    newThisMonth: number;
  };
  projects: {
    total: number;
    active: number;
    completed: number;
    pendingApproval: number;
  };
  disputes: {
    open: number;
    resolved: number;
    escalated: number;
  };
}

export interface RecentActivity {
  type: string;
  id: string;
  description: string;
  createdAt: Date;
}

// ========== User Types ==========
export interface AdminUserListItem {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  identityVerified: boolean;
  createdAt: Date;
  lastLoginAt?: Date;
  suspensionReason?: string;
}

export interface UserFilters {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// ========== Project Types ==========
export interface AdminProject {
  id: string;
  title: string;
  description: string;
  status: string;
  clientId: string;
  budgetMin: number;
  budgetMax: number;
  createdAt: Date;
}

export interface ProjectFilters {
  status?: string;
  page?: number;
  limit?: number;
}

// ========== Dispute Types ==========
export enum DisputeStatus {
  OPEN = 'OPEN',
  UNDER_REVIEW = 'UNDER_REVIEW',
  RESOLVED = 'RESOLVED',
  ESCALATED = 'ESCALATED',
  CLOSED = 'CLOSED',
}

export enum DisputeType {
  PAYMENT = 'PAYMENT',
  QUALITY = 'QUALITY',
  DEADLINE = 'DEADLINE',
  COMMUNICATION = 'COMMUNICATION',
  SCOPE = 'SCOPE',
  OTHER = 'OTHER',
}

export enum DisputeResolution {
  FAVOR_CLIENT = 'FAVOR_CLIENT',
  FAVOR_CONTRACTOR = 'FAVOR_CONTRACTOR',
  MUTUAL_AGREEMENT = 'MUTUAL_AGREEMENT',
  PARTIAL_REFUND = 'PARTIAL_REFUND',
  NO_ACTION = 'NO_ACTION',
}

export interface Dispute {
  id: string;
  projectId: string;
  raisedBy: string;
  againstUser: string;
  type: DisputeType;
  status: DisputeStatus;
  subject: string;
  description: string;
  disputedAmount?: number;
  priority: number;
  assignedAdminId?: string;
  resolution?: DisputeResolution;
  resolutionNotes?: string;
  createdAt: Date;
  resolvedAt?: Date;
}

export interface DisputeFilters {
  status?: DisputeStatus;
  type?: DisputeType;
  assignedAdminId?: string;
  page?: number;
  limit?: number;
}

// ========== Audit Log Types ==========
export enum AdminActionType {
  USER_SUSPENDED = 'USER_SUSPENDED',
  USER_UNSUSPENDED = 'USER_UNSUSPENDED',
  USER_LOCKED = 'USER_LOCKED',
  USER_UNLOCKED = 'USER_UNLOCKED',
  USER_ACTIVATED = 'USER_ACTIVATED',
  USER_DEACTIVATED = 'USER_DEACTIVATED',
  USER_ROLE_CHANGED = 'USER_ROLE_CHANGED',
  USER_DELETED = 'USER_DELETED',
  PROJECT_APPROVED = 'PROJECT_APPROVED',
  PROJECT_REJECTED = 'PROJECT_REJECTED',
  PROJECT_SUSPENDED = 'PROJECT_SUSPENDED',
  PROJECT_RESTORED = 'PROJECT_RESTORED',
  PROJECT_FORCE_CLOSED = 'PROJECT_FORCE_CLOSED',
  DISPUTE_CREATED = 'DISPUTE_CREATED',
  DISPUTE_ASSIGNED = 'DISPUTE_ASSIGNED',
  DISPUTE_RESOLVED = 'DISPUTE_RESOLVED',
  DISPUTE_ESCALATED = 'DISPUTE_ESCALATED',
}

export interface AuditLog {
  id: string;
  adminId: string;
  actionType: AdminActionType;
  targetUserId?: string;
  targetEntityId?: string;
  targetEntityType?: string;
  reason?: string;
  previousState?: Record<string, any>;
  newState?: Record<string, any>;
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

export interface AuditLogFilters {
  adminId?: string;
  targetUserId?: string;
  actionType?: AdminActionType;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

// ========== Analytics Types ==========
export interface UserGrowthData {
  date: string;
  count: number;
}

export interface ProjectStatsData {
  status: string;
  count: number;
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly configService = inject(ConfigService);

  private get apiUrl(): string {
    return `${this.configService.get<string>('apiUrl') || '/api'}/admin`;
  }

  // ========== Dashboard ==========
  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.apiUrl}/dashboard`, {
      withCredentials: true,
    });
  }

  getRecentActivity(limit = 10): Observable<RecentActivity[]> {
    return this.http.get<RecentActivity[]>(
      `${this.apiUrl}/activity/recent?limit=${limit}`,
      { withCredentials: true }
    );
  }

  // ========== Users ==========
  getUsers(filters: UserFilters): Observable<PaginatedResponse<AdminUserListItem>> {
    let params = new HttpParams();
    if (filters.role) params = params.set('role', filters.role);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.page) params = params.set('page', filters.page.toString());
    if (filters.limit) params = params.set('limit', filters.limit.toString());

    return this.http.get<PaginatedResponse<AdminUserListItem>>(
      `${this.apiUrl}/users`,
      { params, withCredentials: true }
    );
  }

  getUserDetails(userId: string): Observable<AdminUserListItem> {
    return this.http.get<AdminUserListItem>(`${this.apiUrl}/users/${userId}`, {
      withCredentials: true,
    });
  }

  suspendUser(userId: string, reason: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(
      `${this.apiUrl}/users/${userId}/suspend`,
      { reason },
      { withCredentials: true }
    );
  }

  unsuspendUser(userId: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(
      `${this.apiUrl}/users/${userId}/unsuspend`,
      {},
      { withCredentials: true }
    );
  }

  lockUser(userId: string, reason: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(
      `${this.apiUrl}/users/${userId}/lock`,
      { reason },
      { withCredentials: true }
    );
  }

  unlockUser(userId: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(
      `${this.apiUrl}/users/${userId}/unlock`,
      {},
      { withCredentials: true }
    );
  }

  activateUser(userId: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(
      `${this.apiUrl}/users/${userId}/activate`,
      {},
      { withCredentials: true }
    );
  }

  deactivateUser(userId: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(
      `${this.apiUrl}/users/${userId}/deactivate`,
      {},
      { withCredentials: true }
    );
  }

  changeUserRole(
    userId: string,
    newRole: UserRole,
    reason?: string
  ): Observable<{ success: boolean }> {
    return this.http.patch<{ success: boolean }>(
      `${this.apiUrl}/users/${userId}/role`,
      { newRole, reason },
      { withCredentials: true }
    );
  }

  // ========== Projects ==========
  getProjects(filters: ProjectFilters): Observable<PaginatedResponse<AdminProject>> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.page) params = params.set('page', filters.page.toString());
    if (filters.limit) params = params.set('limit', filters.limit.toString());

    return this.http.get<PaginatedResponse<AdminProject>>(
      `${this.apiUrl}/projects`,
      { params, withCredentials: true }
    );
  }

  getPendingProjects(): Observable<AdminProject[]> {
    return this.http.get<AdminProject[]>(
      `${this.apiUrl}/projects/pending-approval`,
      { withCredentials: true }
    );
  }

  approveProject(projectId: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(
      `${this.apiUrl}/projects/${projectId}/approve`,
      {},
      { withCredentials: true }
    );
  }

  rejectProject(projectId: string, reason: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(
      `${this.apiUrl}/projects/${projectId}/reject`,
      { reason },
      { withCredentials: true }
    );
  }

  suspendProject(projectId: string, reason: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(
      `${this.apiUrl}/projects/${projectId}/suspend`,
      { reason },
      { withCredentials: true }
    );
  }

  forceCloseProject(projectId: string, reason: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(
      `${this.apiUrl}/projects/${projectId}/force-close`,
      { reason },
      { withCredentials: true }
    );
  }

  // ========== Disputes ==========
  getDisputes(filters: DisputeFilters): Observable<PaginatedResponse<Dispute>> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.type) params = params.set('type', filters.type);
    if (filters.assignedAdminId) params = params.set('assignedAdminId', filters.assignedAdminId);
    if (filters.page) params = params.set('page', filters.page.toString());
    if (filters.limit) params = params.set('limit', filters.limit.toString());

    return this.http.get<PaginatedResponse<Dispute>>(`${this.apiUrl}/disputes`, {
      params,
      withCredentials: true,
    });
  }

  getDisputeStats(): Observable<Record<DisputeStatus, number>> {
    return this.http.get<Record<DisputeStatus, number>>(
      `${this.apiUrl}/disputes/stats`,
      { withCredentials: true }
    );
  }

  getOpenDisputes(): Observable<Dispute[]> {
    return this.http.get<Dispute[]>(`${this.apiUrl}/disputes/open`, {
      withCredentials: true,
    });
  }

  getUnassignedDisputes(): Observable<Dispute[]> {
    return this.http.get<Dispute[]>(`${this.apiUrl}/disputes/unassigned`, {
      withCredentials: true,
    });
  }

  getDisputeDetails(disputeId: string): Observable<Dispute> {
    return this.http.get<Dispute>(`${this.apiUrl}/disputes/${disputeId}`, {
      withCredentials: true,
    });
  }

  assignDispute(disputeId: string, adminId: string): Observable<Dispute> {
    return this.http.post<Dispute>(
      `${this.apiUrl}/disputes/${disputeId}/assign`,
      { adminId },
      { withCredentials: true }
    );
  }

  resolveDispute(
    disputeId: string,
    resolution: DisputeResolution,
    notes: string
  ): Observable<Dispute> {
    return this.http.post<Dispute>(
      `${this.apiUrl}/disputes/${disputeId}/resolve`,
      { resolution, notes },
      { withCredentials: true }
    );
  }

  escalateDispute(disputeId: string, reason: string): Observable<Dispute> {
    return this.http.post<Dispute>(
      `${this.apiUrl}/disputes/${disputeId}/escalate`,
      { reason },
      { withCredentials: true }
    );
  }

  // ========== Audit Logs ==========
  getAuditLogs(filters: AuditLogFilters): Observable<PaginatedResponse<AuditLog>> {
    let params = new HttpParams();
    if (filters.adminId) params = params.set('adminId', filters.adminId);
    if (filters.targetUserId) params = params.set('targetUserId', filters.targetUserId);
    if (filters.actionType) params = params.set('actionType', filters.actionType);
    if (filters.startDate) params = params.set('startDate', filters.startDate);
    if (filters.endDate) params = params.set('endDate', filters.endDate);
    if (filters.page) params = params.set('page', filters.page.toString());
    if (filters.limit) params = params.set('limit', filters.limit.toString());

    return this.http.get<PaginatedResponse<AuditLog>>(`${this.apiUrl}/audit-logs`, {
      params,
      withCredentials: true,
    });
  }

  getEntityAuditHistory(entityType: string, entityId: string): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(
      `${this.apiUrl}/audit-logs/entity/${entityType}/${entityId}`,
      { withCredentials: true }
    );
  }

  // ========== Analytics ==========
  getUserGrowth(startDate?: string, endDate?: string): Observable<UserGrowthData[]> {
    let params = new HttpParams();
    if (startDate) params = params.set('startDate', startDate);
    if (endDate) params = params.set('endDate', endDate);

    return this.http.get<UserGrowthData[]>(`${this.apiUrl}/analytics/user-growth`, {
      params,
      withCredentials: true,
    });
  }

  getProjectStats(startDate?: string, endDate?: string): Observable<ProjectStatsData[]> {
    let params = new HttpParams();
    if (startDate) params = params.set('startDate', startDate);
    if (endDate) params = params.set('endDate', endDate);

    return this.http.get<ProjectStatsData[]>(`${this.apiUrl}/analytics/project-stats`, {
      params,
      withCredentials: true,
    });
  }
}
