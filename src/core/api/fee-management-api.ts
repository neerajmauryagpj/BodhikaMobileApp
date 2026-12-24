import { createApiClient } from '@/core/api/client';

export interface FeeCategoryRecord {
  id: number;
  name: string;
  type: string;
  description: string | null;
  is_active: boolean;
  fee_structures_count: number;
}

export interface FeeClassOption {
  id: number;
  name: string;
}

export interface FeeStudentOption {
  id: number;
  full_name: string;
  admission_no: string | null;
  class_id: number;
  class: string | null;
}

export interface FeeStructureRecord {
  id: number;
  class_id: number;
  fee_category_id: number;
  academic_year: string;
  amount: number;
  due_date: string | null;
  frequency: string;
  description: string | null;
  is_active: boolean;
  school_class: { id: number; name: string } | null;
  fee_category: { id: number; name: string; type: string } | null;
}

export interface FeePaymentRecord {
  id: number;
  receipt_no: string;
  student_id: number;
  fee_structure_id: number;
  amount_due: number;
  amount_paid: number;
  discount: number;
  fine: number;
  balance: number;
  payment_date: string | null;
  month_year: string | null;
  method: string;
  status: 'paid' | 'partial' | 'pending' | 'overdue';
  note: string | null;
  student: {
    id: number;
    full_name: string;
    admission_no: string | null;
    school_class: { id: number; name: string } | null;
  } | null;
  fee_structure: {
    academic_year: string;
    frequency: string;
    fee_category: { id: number; name: string; type: string } | null;
  } | null;
}

export interface FeePage<T> {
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
  capabilities: {
    can_manage?: boolean;
    can_collect?: boolean;
    can_view_reports?: boolean;
  };
  stats?: {
    total_collected: number;
    total_outstanding: number;
    paid_count: number;
    pending_count: number;
  };
  message: string;
}

export interface FeeLedger {
  linked: boolean;
  student: {
    id: number;
    full_name: string;
    admission_no: string | null;
    class: string | null;
  } | null;
  summary: {
    total_due: number;
    total_paid: number;
    balance: number;
  };
  payments: FeePaymentRecord[];
}

export interface FamilyFeeLedger {
  linked: boolean;
  children: FeeLedger[];
}

interface ApiResponse<T> {
  data: T;
  message: string;
}

export const feeManagementApi = {
  classes() {
    return createApiClient()
      .get<ApiResponse<FeeClassOption[]>>('/api/v1/school/fees/classes')
      .then((response) => response.data.data);
  },
  students(params: { search?: string; class_id?: number } = {}) {
    return createApiClient()
      .get<ApiResponse<FeeStudentOption[]>>('/api/v1/school/fees/students', { params })
      .then((response) => response.data.data);
  },
  categories(params: { search?: string; active?: boolean; page?: number; per_page?: number } = {}) {
    const serializedParams = {
      ...params,
      active: params.active === undefined ? undefined : params.active ? 1 : 0,
    };
    return createApiClient()
      .get<FeePage<FeeCategoryRecord>>('/api/v1/school/fees/categories', { params: serializedParams })
      .then((response) => response.data);
  },
  createCategory(payload: {
    name: string;
    type: string;
    description?: string;
    is_active?: boolean;
  }) {
    return createApiClient()
      .post<ApiResponse<FeeCategoryRecord>>('/api/v1/school/fees/categories', payload)
      .then((response) => response.data.data);
  },
  structures(params: {
    class_id?: number;
    category_id?: number;
    academic_year?: string;
    active?: boolean;
    page?: number;
    per_page?: number;
  } = {}) {
    const serializedParams = {
      ...params,
      active: params.active === undefined ? undefined : params.active ? 1 : 0,
    };
    return createApiClient()
      .get<FeePage<FeeStructureRecord>>('/api/v1/school/fees/structures', { params: serializedParams })
      .then((response) => response.data);
  },
  createStructure(payload: {
    class_id: number;
    fee_category_id: number;
    academic_year: string;
    amount: number;
    due_date?: string | null;
    frequency: string;
    description?: string;
    is_active?: boolean;
  }) {
    return createApiClient()
      .post<ApiResponse<FeeStructureRecord>>('/api/v1/school/fees/structures', payload)
      .then((response) => response.data.data);
  },
  payments(params: {
    student_id?: number;
    class_id?: number;
    status?: string;
    month_year?: string;
    page?: number;
    per_page?: number;
  } = {}) {
    return createApiClient()
      .get<FeePage<FeePaymentRecord>>('/api/v1/school/fees/payments', { params })
      .then((response) => response.data);
  },
  collectPayment(payload: {
    student_id: number;
    fee_structure_id: number;
    amount_paid: number;
    discount?: number;
    fine?: number;
    payment_date: string;
    month_year?: string;
    method: string;
    note?: string;
  }) {
    return createApiClient()
      .post<ApiResponse<FeePaymentRecord>>('/api/v1/school/fees/payments', payload)
      .then((response) => response.data.data);
  },
  studentLedger() {
    return createApiClient()
      .get<ApiResponse<FeeLedger>>('/api/v1/student/fees')
      .then((response) => response.data.data);
  },
  parentLedger() {
    return createApiClient()
      .get<ApiResponse<FamilyFeeLedger>>('/api/v1/parent/fees')
      .then((response) => response.data.data);
  },
};
