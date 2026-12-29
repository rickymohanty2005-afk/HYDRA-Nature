import { api } from './api';

export type OnboardingStatus =
  | 'Pending'
  | 'In Progress'
  | 'Completed'
  | 'Active'
  | 'On Notice'
  | 'Exited';

export type EmploymentType = 'Full-Time' | 'Part-Time' | 'Contract' | 'Intern';

export type LeaveType =
  | 'Casual Leave'
  | 'Sick Leave'
  | 'Earned / Paid Leave'
  | 'Half Day'
  | 'Unpaid / LWP'
  | 'Emergency'
  | 'Other';

export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface OnboardingChecklist {
  idVerified: boolean;
  offerSigned: boolean;
  bankDetailsSubmitted: boolean;
  portalAccessGranted: boolean;
}

export interface EmployeeRecord {
  _id: string;
  empId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  employmentType: EmploymentType;
  joiningDate: string;
  workLocation: string;
  assignedStoreNo: string;
  monthlySalary: number;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  onboardingStatus: OnboardingStatus;
  onboardingChecklist: OnboardingChecklist;
  notes: string;
  leaveSummary?: {
    approvedLeaveCount: number;
    approvedLeaveDays: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface EmployeePayload {
  empId: string;
  fullName: string;
  email?: string;
  phone: string;
  department?: string;
  designation?: string;
  employmentType?: EmploymentType;
  joiningDate: string;
  workLocation?: string;
  assignedStoreNo?: string;
  monthlySalary?: number;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  onboardingStatus?: OnboardingStatus;
  onboardingChecklist?: OnboardingChecklist;
  notes?: string;
}

export interface EmployeeStats {
  totalEmployees: number;
  activeCount: number;
  onboardingInProgressCount: number;
  exitedCount: number;
}

export interface EmployeeLeaveRecord {
  _id: string;
  employee: string;
  empId: string;
  employeeName: string;
  department: string;
  designation: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  totalDays: number;
  status: LeaveStatus;
  notes: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeavePayload {
  empId: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  totalDays?: number;
  status?: LeaveStatus;
  notes?: string;
}

export interface LeaveStats {
  totalRecords: number;
  approvedCount: number;
  pendingCount: number;
  totalApprovedDays: number;
  onLeaveTodayCount: number;
}

export const employeeService = {
  // Module 1: Employee Onboarding
  getAllEmployees: async (params?: {
    department?: string;
    onboardingStatus?: string;
    search?: string;
  }): Promise<{ employees: EmployeeRecord[]; stats: EmployeeStats }> => {
    const res = await api.get('/admin/employees', { params });
    return res.data.data;
  },

  createEmployee: async (payload: EmployeePayload): Promise<EmployeeRecord> => {
    const res = await api.post('/admin/employees', payload);
    return res.data.data;
  },

  updateEmployee: async (id: string, payload: Partial<EmployeePayload>): Promise<EmployeeRecord> => {
    const res = await api.put(`/admin/employees/${id}`, payload);
    return res.data.data;
  },

  deleteEmployee: async (id: string): Promise<void> => {
    await api.delete(`/admin/employees/${id}`);
  },

  // Module 2: Leave Management (Calendar-Wise + empId)
  getAllLeaves: async (params?: {
    month?: string;
    empId?: string;
    status?: string;
    leaveType?: string;
    search?: string;
  }): Promise<{ leaves: EmployeeLeaveRecord[]; stats: LeaveStats }> => {
    const res = await api.get('/admin/employees/leaves', { params });
    return res.data.data;
  },

  createLeave: async (payload: LeavePayload): Promise<EmployeeLeaveRecord> => {
    const res = await api.post('/admin/employees/leaves', payload);
    return res.data.data;
  },

  updateLeave: async (id: string, payload: Partial<LeavePayload>): Promise<EmployeeLeaveRecord> => {
    const res = await api.put(`/admin/employees/leaves/${id}`, payload);
    return res.data.data;
  },

  deleteLeave: async (id: string): Promise<void> => {
    await api.delete(`/admin/employees/leaves/${id}`);
  },
};
