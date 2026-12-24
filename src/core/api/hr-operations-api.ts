import { createApiClient } from '@/core/api/client';

export interface ApiCapabilities {
  [key: string]: boolean;
}

export interface LeaveTypeRecord {
  id: number;
  name: string;
  max_days_per_year: number;
  is_paid: boolean;
  description: string | null;
  is_active: boolean;
  leave_requests_count?: number;
}

export interface LeaveRequestRecord {
  id: number;
  staff_id: number;
  leave_type_id: number;
  start_date: string;
  end_date: string;
  days: number;
  reason: string | null;
  status: 'pending' | 'approved' | 'rejected';
  approval_note: string | null;
  actioned_at: string | null;
  staff: {
    id: number;
    full_name: string;
    emp_id: string | null;
    department: { id: number; name: string } | null;
  } | null;
  leave_type: { id: number; name: string; is_paid: boolean } | null;
  approved_by: { id: number; name: string } | null;
}

export interface SalaryStructureRecord {
  basic_salary: number;
  allowances: Array<{ label: string; amount: number }>;
  deductions: Array<{ label: string; amount: number }>;
  gross_salary: number;
  total_allowances: number;
  total_deductions: number;
  net_salary: number;
}

export interface SalaryStaffRecord {
  id: number;
  first_name: string;
  last_name: string | null;
  emp_id: string | null;
  department: { id: number; name: string } | null;
  designation: { id: number; name: string } | null;
  salary_structure: SalaryStructureRecord | null;
}

export interface PayrollRecord {
  id: number;
  staff_id: number;
  month_year: string;
  basic_salary: number;
  total_allowances: number;
  total_deductions: number;
  net_salary: number;
  working_days: number;
  present_days: number;
  leave_days: number;
  allowances_snapshot: Array<{ label: string; amount: number }>;
  deductions_snapshot: Array<{ label: string; amount: number }>;
  status: 'draft' | 'generated' | 'paid';
  paid_on: string | null;
  note: string | null;
  staff: {
    id: number;
    full_name: string;
    emp_id: string | null;
    department: { id: number; name: string } | null;
    designation: { id: number; name: string } | null;
  } | null;
}

export interface HrPage<T> {
  data: T[];
  meta: {
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
  };
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  capabilities: ApiCapabilities;
  stats?: {
    total_net: number;
    paid_count: number;
    draft_count: number;
    generated_count: number;
  };
  message: string;
}

interface ApiResponse<T> {
  data: T;
  capabilities?: ApiCapabilities;
  message: string;
}

export const hrOperationsApi = {
  leaveTypes(params: { search?: string; active?: boolean; page?: number; per_page?: number } = {}) {
    const serializedParams = {
      ...params,
      active: params.active === undefined ? undefined : params.active ? 1 : 0,
    };
    return createApiClient().get<HrPage<LeaveTypeRecord>>('/api/v1/school/leave-types', { params: serializedParams })
      .then((response) => response.data);
  },
  createLeaveType(payload: Partial<LeaveTypeRecord>) {
    return createApiClient().post<ApiResponse<LeaveTypeRecord>>('/api/v1/school/leave-types', payload)
      .then((response) => response.data.data);
  },
  updateLeaveType(id: number, payload: Partial<LeaveTypeRecord>) {
    return createApiClient().put<ApiResponse<LeaveTypeRecord>>(`/api/v1/school/leave-types/${id}`, payload)
      .then((response) => response.data.data);
  },
  deleteLeaveType(id: number) {
    return createApiClient().delete(`/api/v1/school/leave-types/${id}`);
  },
  leaves(params: {
    status?: string;
    staff_id?: number;
    department_id?: number;
    page?: number;
    per_page?: number;
  } = {}) {
    return createApiClient().get<HrPage<LeaveRequestRecord>>('/api/v1/school/leaves', { params })
      .then((response) => response.data);
  },
  leave(id: number) {
    return createApiClient().get<ApiResponse<LeaveRequestRecord>>(`/api/v1/school/leaves/${id}`)
      .then((response) => response.data.data);
  },
  applyLeave(payload: {
    staff_id?: number;
    leave_type_id: number;
    start_date: string;
    end_date: string;
    reason?: string;
  }) {
    return createApiClient().post<ApiResponse<LeaveRequestRecord>>('/api/v1/school/leaves', payload)
      .then((response) => response.data.data);
  },
  actionLeave(id: number, action: 'approved' | 'rejected', approvalNote?: string) {
    return createApiClient().put<ApiResponse<LeaveRequestRecord>>(
      `/api/v1/school/leaves/${id}/approve`,
      { action, approval_note: approvalNote ?? null },
    ).then((response) => response.data.data);
  },
  cancelLeave(id: number) {
    return createApiClient().delete(`/api/v1/school/leaves/${id}`);
  },
  salaryStructures(params: { department_id?: number; page?: number; per_page?: number } = {}) {
    return createApiClient().get<HrPage<SalaryStaffRecord>>('/api/v1/school/salary-structures', { params })
      .then((response) => response.data);
  },
  saveSalaryStructure(staffId: number, payload: {
    basic_salary: number;
    allowances: Array<{ label: string; amount: number }>;
    deductions: Array<{ label: string; amount: number }>;
  }) {
    return createApiClient().put<ApiResponse<SalaryStructureRecord>>(
      `/api/v1/school/salary-structures/${staffId}`,
      payload,
    ).then((response) => response.data.data);
  },
  payrolls(params: {
    month_year?: string;
    department_id?: number;
    status?: string;
    page?: number;
    per_page?: number;
  } = {}) {
    return createApiClient().get<HrPage<PayrollRecord>>('/api/v1/school/payroll', { params })
      .then((response) => response.data);
  },
  payroll(id: number) {
    return createApiClient().get<ApiResponse<PayrollRecord>>(`/api/v1/school/payroll/${id}`)
      .then((response) => response.data.data);
  },
  generatePayroll(payload: {
    month_year: string;
    department_id?: number | null;
    working_days: number;
  }) {
    return createApiClient().post<ApiResponse<{ generated_count: number }>>(
      '/api/v1/school/payroll/generate',
      payload,
    ).then((response) => response.data.data);
  },
  markPayrollPaid(id: number) {
    return createApiClient().put<ApiResponse<PayrollRecord>>(`/api/v1/school/payroll/${id}/paid`)
      .then((response) => response.data.data);
  },
};
