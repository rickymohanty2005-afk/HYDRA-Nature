import React, { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  UserPlus,
  Calendar as CalendarIcon,
  Users,
  CheckCircle2,
  Clock,
  Search,
  Edit3,
  Trash2,
  X,
  Plus,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  BadgeCheck,
  FileText,
  Phone,
  Mail,
  Building2,
  AlertCircle,
  Check,
  Ban,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppSelector } from '../../store';
import {
  employeeService,
  EmployeeLeaveRecord,
  EmployeePayload,
  EmployeeRecord,
  EmployeeStats,
  EmploymentType,
  LeavePayload,
  LeaveStats,
  LeaveStatus,
  LeaveType,
  OnboardingStatus,
} from '../../services/employeeService';
import { getTodayISO } from '../../utils/stockSync';
import { HydraHaloLoader } from '../../components/common/HydraHaloLoader';

const DEPARTMENTS = [
  'Sales',
  'Operations',
  'Warehouse',
  'Marketing',
  'Finance',
  'Formulation & Lab',
  'Customer Support',
  'HR & Admin',
  'Management',
];

const EMPLOYMENT_TYPES: EmploymentType[] = ['Full-Time', 'Part-Time', 'Contract', 'Intern'];

const ONBOARDING_STATUSES: OnboardingStatus[] = [
  'Pending',
  'In Progress',
  'Completed',
  'Active',
  'On Notice',
  'Exited',
];

const LEAVE_TYPES: LeaveType[] = [
  'Casual Leave',
  'Sick Leave',
  'Earned / Paid Leave',
  'Half Day',
  'Unpaid / LWP',
  'Emergency',
  'Other',
];

const LEAVE_STATUSES: LeaveStatus[] = ['Approved', 'Pending', 'Rejected', 'Cancelled'];

const ONBOARDING_BADGE: Record<OnboardingStatus, string> = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/25 dark:text-amber-300 dark:border-amber-800',
  'In Progress': 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-900/25 dark:text-sky-300 dark:border-sky-800',
  Completed: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/25 dark:text-cyan-300 dark:border-cyan-800',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:border-emerald-800',
  'On Notice': 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/25 dark:text-orange-300 dark:border-orange-800',
  Exited: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/25 dark:text-red-300 dark:border-red-800',
};

const LEAVE_STATUS_BADGE: Record<LeaveStatus, string> = {
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800',
  Rejected: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
  Cancelled: 'bg-gray-100 text-gray-600 border-gray-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
};

const EMPTY_EMP_STATS: EmployeeStats = {
  totalEmployees: 0,
  activeCount: 0,
  onboardingInProgressCount: 0,
  exitedCount: 0,
};

const EMPTY_LEAVE_STATS: LeaveStats = {
  totalRecords: 0,
  approvedCount: 0,
  pendingCount: 0,
  totalApprovedDays: 0,
  onLeaveTodayCount: 0,
};

const calcDays = (startDate: string, endDate: string, leaveType: LeaveType): number => {
  if (!startDate || !endDate) return 0;
  if (leaveType === 'Half Day' && startDate === endDate) return 0.5;
  const s = new Date(`${startDate}T00:00:00Z`);
  const e = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  return Math.floor((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
};

const getCurrentMonthStr = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const shiftMonth = (monthStr: string, delta: number): string => {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

const formatMonthLabel = (monthStr: string): string => {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};

const EmployeeLifecyclePage: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);
  const today = getTodayISO();

  const [activeModule, setActiveModule] = useState<'onboarding' | 'leaves'>('onboarding');

  // Module 1: Employees state
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [empStats, setEmpStats] = useState<EmployeeStats>(EMPTY_EMP_STATS);
  const [empLoading, setEmpLoading] = useState(true);
  const [empSearch, setEmpSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<EmployeeRecord | null>(null);
  const [savingEmp, setSavingEmp] = useState(false);
  const [empForm, setEmpForm] = useState<EmployeePayload>({
    empId: '',
    fullName: '',
    email: '',
    phone: '',
    department: 'Sales',
    designation: '',
    employmentType: 'Full-Time',
    joiningDate: today,
    workLocation: '',
    assignedStoreNo: '',
    monthlySalary: 0,
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    onboardingStatus: 'In Progress',
    onboardingChecklist: {
      idVerified: false,
      offerSigned: false,
      bankDetailsSubmitted: false,
      portalAccessGranted: false,
    },
    notes: '',
  });

  // Module 2: Leave Management state
  const [calendarMonth, setCalendarMonth] = useState<string>(getCurrentMonthStr());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(today);
  const [leaves, setLeaves] = useState<EmployeeLeaveRecord[]>([]);
  const [leaveStats, setLeaveStats] = useState<LeaveStats>(EMPTY_LEAVE_STATS);
  const [leaveLoading, setLeaveLoading] = useState(true);
  const [leaveEmpFilter, setLeaveEmpFilter] = useState('ALL');
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('All');
  const [leaveSearch, setLeaveSearch] = useState('');

  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [editingLeave, setEditingLeave] = useState<EmployeeLeaveRecord | null>(null);
  const [savingLeave, setSavingLeave] = useState(false);
  const [leaveForm, setLeaveForm] = useState<LeavePayload>({
    empId: '',
    leaveType: 'Casual Leave',
    startDate: today,
    endDate: today,
    totalDays: 1,
    status: 'Approved',
    notes: '',
  });

  if (user && user.role !== 'admin') {
    return <Navigate to="/admin/sales-portal" replace />;
  }

  const fetchEmployees = async () => {
    try {
      setEmpLoading(true);
      const data = await employeeService.getAllEmployees();
      setEmployees(data.employees || []);
      setEmpStats(data.stats || EMPTY_EMP_STATS);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load employees');
    } finally {
      setEmpLoading(false);
    }
  };

  const fetchLeaves = async () => {
    try {
      setLeaveLoading(true);
      const data = await employeeService.getAllLeaves({
        month: calendarMonth,
        empId: leaveEmpFilter !== 'ALL' ? leaveEmpFilter : undefined,
        status: leaveStatusFilter !== 'All' ? leaveStatusFilter : undefined,
      });
      setLeaves(data.leaves || []);
      setLeaveStats(data.stats || EMPTY_LEAVE_STATS);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load leave calendar');
    } finally {
      setLeaveLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    fetchLeaves();
  }, [calendarMonth, leaveEmpFilter, leaveStatusFilter]);

  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    return employees.filter((e) => {
      if (deptFilter !== 'All' && e.department !== deptFilter) return false;
      if (statusFilter !== 'All' && e.onboardingStatus !== statusFilter) return false;
      if (q) {
        const hay = `${e.empId} ${e.fullName} ${e.email} ${e.phone} ${e.department} ${e.designation} ${e.assignedStoreNo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [employees, empSearch, deptFilter, statusFilter]);

  const filteredLeaves = useMemo(() => {
    const q = leaveSearch.trim().toLowerCase();
    if (!q) return leaves;
    return leaves.filter((l) =>
      `${l.empId} ${l.employeeName} ${l.department} ${l.leaveType} ${l.notes}`
        .toLowerCase()
        .includes(q)
    );
  }, [leaves, leaveSearch]);

  // Build calendar grid for calendarMonth
  const calendarDays = useMemo(() => {
    const [year, month] = calendarMonth.split('-').map(Number);
    const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month, 0).getDate();
    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ dateStr, dayNum: day });
    }
    return cells;
  }, [calendarMonth]);

  // Map dateStr -> leaves active on that date
  const leavesByDate = useMemo(() => {
    const map = new Map<string, EmployeeLeaveRecord[]>();
    for (const cell of calendarDays) {
      if (!cell.dateStr) continue;
      const d = cell.dateStr;
      const matching = filteredLeaves.filter(
        (l) => l.status !== 'Cancelled' && l.startDate <= d && l.endDate >= d
      );
      if (matching.length > 0) {
        map.set(d, matching);
      }
    }
    return map;
  }, [calendarDays, filteredLeaves]);

  const selectedDateLeaves = useMemo(() => {
    return filteredLeaves.filter(
      (l) =>
        l.status !== 'Cancelled' &&
        l.startDate <= selectedCalendarDate &&
        l.endDate >= selectedCalendarDate
    );
  }, [filteredLeaves, selectedCalendarDate]);

  // Employee modal handlers
  const openAddEmployee = () => {
    setEditingEmp(null);
    setEmpForm({
      empId: `HYD-EMP-${String(employees.length + 101)}`,
      fullName: '',
      email: '',
      phone: '',
      department: 'Sales',
      designation: '',
      employmentType: 'Full-Time',
      joiningDate: today,
      workLocation: '',
      assignedStoreNo: '',
      monthlySalary: 0,
      address: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      onboardingStatus: 'In Progress',
      onboardingChecklist: {
        idVerified: false,
        offerSigned: false,
        bankDetailsSubmitted: false,
        portalAccessGranted: false,
      },
      notes: '',
    });
    setEmpModalOpen(true);
  };

  const openEditEmployee = (emp: EmployeeRecord) => {
    setEditingEmp(emp);
    setEmpForm({
      empId: emp.empId,
      fullName: emp.fullName,
      email: emp.email || '',
      phone: emp.phone,
      department: emp.department,
      designation: emp.designation,
      employmentType: emp.employmentType,
      joiningDate: emp.joiningDate,
      workLocation: emp.workLocation || '',
      assignedStoreNo: emp.assignedStoreNo || '',
      monthlySalary: emp.monthlySalary || 0,
      address: emp.address || '',
      emergencyContactName: emp.emergencyContactName || '',
      emergencyContactPhone: emp.emergencyContactPhone || '',
      onboardingStatus: emp.onboardingStatus,
      onboardingChecklist: emp.onboardingChecklist || {
        idVerified: false,
        offerSigned: false,
        bankDetailsSubmitted: false,
        portalAccessGranted: false,
      },
      notes: emp.notes || '',
    });
    setEmpModalOpen(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empForm.empId.trim() || !empForm.fullName.trim() || !empForm.phone.trim()) {
      toast.error('Custom Employee ID, Full Name, and Phone are required');
      return;
    }

    try {
      setSavingEmp(true);
      if (editingEmp) {
        await employeeService.updateEmployee(editingEmp._id, empForm);
        toast.success(`Updated ${empForm.empId.toUpperCase()}`);
      } else {
        await employeeService.createEmployee(empForm);
        toast.success(`Onboarded ${empForm.empId.toUpperCase()}`);
      }
      setEmpModalOpen(false);
      await Promise.all([fetchEmployees(), fetchLeaves()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save employee');
    } finally {
      setSavingEmp(false);
    }
  };

  const handleDeleteEmployee = async (emp: EmployeeRecord) => {
    if (!window.confirm(`Delete employee ${emp.empId} (${emp.fullName}) and their leave records?`)) {
      return;
    }
    try {
      await employeeService.deleteEmployee(emp._id);
      toast.success(`Deleted ${emp.empId}`);
      await Promise.all([fetchEmployees(), fetchLeaves()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete employee');
    }
  };

  // Leave modal handlers
  const openAddLeave = (presetDate?: string, presetEmpId?: string) => {
    const d = presetDate || selectedCalendarDate || today;
    setEditingLeave(null);
    setLeaveForm({
      empId: presetEmpId || employees[0]?.empId || '',
      leaveType: 'Casual Leave',
      startDate: d,
      endDate: d,
      totalDays: 1,
      status: 'Approved',
      notes: '',
    });
    setLeaveModalOpen(true);
  };

  const openEditLeave = (leave: EmployeeLeaveRecord) => {
    setEditingLeave(leave);
    setLeaveForm({
      empId: leave.empId,
      leaveType: leave.leaveType,
      startDate: leave.startDate,
      endDate: leave.endDate,
      totalDays: leave.totalDays,
      status: leave.status,
      notes: leave.notes || '',
    });
    setLeaveModalOpen(true);
  };

  const handleLeaveDateOrTypeChange = (
    patch: Partial<Pick<LeavePayload, 'startDate' | 'endDate' | 'leaveType'>>
  ) => {
    const next = { ...leaveForm, ...patch };
    const autoDays = calcDays(next.startDate, next.endDate, next.leaveType);
    setLeaveForm({
      ...next,
      totalDays: autoDays > 0 ? autoDays : next.totalDays,
    });
  };

  const handleSaveLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveForm.empId) {
      toast.error('Please select an Employee ID (empId)');
      return;
    }
    if (!leaveForm.startDate || !leaveForm.endDate || leaveForm.endDate < leaveForm.startDate) {
      toast.error('Please select a valid Start Date and End Date');
      return;
    }

    try {
      setSavingLeave(true);
      if (editingLeave) {
        await employeeService.updateLeave(editingLeave._id, leaveForm);
        toast.success(`Updated leave for ${leaveForm.empId}`);
      } else {
        await employeeService.createLeave(leaveForm);
        toast.success(`Leave recorded for ${leaveForm.empId}`);
      }
      setLeaveModalOpen(false);
      await Promise.all([fetchLeaves(), fetchEmployees()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save leave');
    } finally {
      setSavingLeave(false);
    }
  };

  const handleQuickLeaveStatus = async (leave: EmployeeLeaveRecord, status: LeaveStatus) => {
    try {
      await employeeService.updateLeave(leave._id, { status });
      toast.success(`${leave.empId} leave marked ${status}`);
      await Promise.all([fetchLeaves(), fetchEmployees()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update leave status');
    }
  };

  const handleDeleteLeave = async (leave: EmployeeLeaveRecord) => {
    if (!window.confirm(`Delete leave record for ${leave.empId} (${leave.startDate})?`)) return;
    try {
      await employeeService.deleteLeave(leave._id);
      toast.success(`Deleted leave for ${leave.empId}`);
      await Promise.all([fetchLeaves(), fetchEmployees()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete leave');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Module Switcher */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAEA] bg-white p-5 dark:border-[#26262e] dark:bg-[#121215] lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0b0b0b] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white dark:bg-[#26262e]">
            <BadgeCheck className="h-3.5 w-3.5 text-[#85CED1]" />
            Admin HR &amp; People
          </span>
          <h2 className="mt-2 font-serif text-xl font-normal text-[#0b0b0b] dark:text-[#f4f4f6] sm:text-2xl">
            Employee Lifecycle Management
          </h2>
          <p className="mt-0.5 text-xs text-[#6b6b6b] dark:text-[#9a9aa6]">
            Onboard employees with custom Employee IDs (`empId`) and track calendar-wise leave periods and notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-2xl border border-[#E3EAEA] bg-[#F4F7F7] p-1 dark:border-[#26262e] dark:bg-[#1a1a20]">
            <button
              type="button"
              onClick={() => setActiveModule('onboarding')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                activeModule === 'onboarding'
                  ? 'bg-[#0b0b0b] text-white shadow-sm dark:bg-[#85CED1] dark:text-[#0C241B]'
                  : 'text-[#3d4a4a] dark:text-[#b4b4be]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Employee Onboarding ({employees.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('leaves')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                activeModule === 'leaves'
                  ? 'bg-[#0b0b0b] text-white shadow-sm dark:bg-[#85CED1] dark:text-[#0C241B]'
                  : 'text-[#3d4a4a] dark:text-[#b4b4be]'
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              Leave Management Calendar
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          MODULE 1: EMPLOYEE ONBOARDING (Custom empId + Details)
         ===================================================================== */}
      {activeModule === 'onboarding' && (
        <div className="space-y-5">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
              <div className="flex items-center justify-between text-xs text-[#6b6b6b]">
                <span>Total Employees</span>
                <Users className="h-4 w-4 text-[#85CED1]" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                {empStats.totalEmployees}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
              <div className="flex items-center justify-between text-xs text-[#6b6b6b]">
                <span>Active / Completed</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
                {empStats.activeCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
              <div className="flex items-center justify-between text-xs text-[#6b6b6b]">
                <span>Onboarding In Progress</span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-amber-600 dark:text-amber-400">
                {empStats.onboardingInProgressCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
              <div className="flex items-center justify-between text-xs text-[#6b6b6b]">
                <span>On Notice / Exited</span>
                <AlertCircle className="h-4 w-4 text-red-500" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                {empStats.exitedCount}
              </p>
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215] sm:flex-row sm:items-center sm:justify-between">
            <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa5a5]" />
                <input
                  type="text"
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  placeholder="Search empId, name, phone, store..."
                  className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] py-2 pl-9 pr-3 text-xs text-[#0b0b0b] focus:outline-none dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                aria-label="Filter by department"
                className="rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-xs text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
              >
                <option value="All">All Departments</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by onboarding status"
                className="rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-xs text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
              >
                <option value="All">All Statuses</option>
                {ONBOARDING_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchEmployees}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-xs font-medium text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${empLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={openAddEmployee}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b0b0b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1f2937] dark:bg-[#85CED1] dark:text-[#0C241B]"
              >
                <UserPlus className="h-4 w-4" />
                Onboard Employee
              </button>
            </div>
          </div>

          {/* Employee Table */}
          <div className="overflow-hidden rounded-2xl border border-[#E3EAEA] bg-white dark:border-[#26262e] dark:bg-[#121215]">
            {empLoading ? (
              <div className="flex min-h-[220px] items-center justify-center">
                <HydraHaloLoader label="Loading employees" />
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#6b6b6b]">
                No employees found. Click "Onboard Employee" to add your first employee with a custom `empId`.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left text-xs">
                  <thead className="border-b border-[#E3EAEA] bg-[#F4F7F7] text-[11px] uppercase tracking-wider text-[#6b6b6b] dark:border-[#26262e] dark:bg-[#1a1a20]">
                    <tr>
                      <th className="px-4 py-3">Custom Emp ID</th>
                      <th className="px-4 py-3">Employee &amp; Contact</th>
                      <th className="px-4 py-3">Role &amp; Department</th>
                      <th className="px-4 py-3">Joining &amp; Store</th>
                      <th className="px-4 py-3">Checklist</th>
                      <th className="px-4 py-3">Leaves Taken</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3EAEA] dark:divide-[#26262e]">
                    {filteredEmployees.map((emp) => {
                      const cl = emp.onboardingChecklist || {
                        idVerified: false,
                        offerSigned: false,
                        bankDetailsSubmitted: false,
                        portalAccessGranted: false,
                      };
                      const doneCount = [
                        cl.idVerified,
                        cl.offerSigned,
                        cl.bankDetailsSubmitted,
                        cl.portalAccessGranted,
                      ].filter(Boolean).length;

                      return (
                        <tr key={emp._id} className="hover:bg-[#F9FBFB] dark:hover:bg-[#18181d]">
                          <td className="px-4 py-3.5 align-top">
                            <span className="inline-block rounded-lg bg-[#85CED1]/20 px-2.5 py-1 font-mono text-xs font-bold text-[#0C241B] dark:text-[#85CED1]">
                              {emp.empId}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <p className="text-sm font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                              {emp.fullName}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6b6b6b]">
                              <Phone className="h-3 w-3" />
                              {emp.phone}
                            </p>
                            {emp.email && (
                              <p className="flex items-center gap-1 text-[11px] text-[#6b6b6b]">
                                <Mail className="h-3 w-3" />
                                {emp.email}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <p className="font-medium text-[#0b0b0b] dark:text-[#f4f4f6]">
                              {emp.designation || '—'}
                            </p>
                            <p className="text-[11px] text-[#6b6b6b]">
                              {emp.department} • {emp.employmentType}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <p className="font-medium text-[#0b0b0b] dark:text-[#f4f4f6]">
                              Joined: {emp.joiningDate}
                            </p>
                            {emp.assignedStoreNo && (
                              <p className="text-[11px] text-[#3d4a4a] dark:text-[#b4b4be]">
                                Store: {emp.assignedStoreNo}
                              </p>
                            )}
                            {emp.workLocation && (
                              <p className="text-[11px] text-[#6b6b6b]">{emp.workLocation}</p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#E3EAEA] dark:bg-[#26262e]">
                                <div
                                  className="h-full bg-[#85CED1]"
                                  style={{ width: `${(doneCount / 4) * 100}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-medium">{doneCount}/4</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <p className="font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                              {emp.leaveSummary?.approvedLeaveDays || 0} day(s)
                            </p>
                            <p className="text-[11px] text-[#6b6b6b]">
                              {emp.leaveSummary?.approvedLeaveCount || 0} leave(s)
                            </p>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${ONBOARDING_BADGE[emp.onboardingStatus]}`}
                            >
                              {emp.onboardingStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right align-top">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveModule('leaves');
                                  openAddLeave(today, emp.empId);
                                }}
                                title="Record Leave for this Emp ID"
                                className="rounded-lg border border-[#E3EAEA] px-2 py-1 text-[11px] font-medium text-[#0b0b0b] hover:bg-[#F4F7F7] dark:border-[#26262e] dark:text-[#f4f4f6]"
                              >
                                + Leave
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditEmployee(emp)}
                                title="Edit Employee"
                                className="rounded-lg border border-[#E3EAEA] p-1.5 text-[#0b0b0b] hover:bg-[#F4F7F7] dark:border-[#26262e] dark:text-[#f4f4f6]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteEmployee(emp)}
                                title="Delete Employee"
                                className="rounded-lg border border-[#E3EAEA] p-1.5 text-red-600 hover:bg-red-50 dark:border-[#26262e]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          MODULE 2: LEAVE MANAGEMENT (Calendar-Wise + empId Period Tracking)
         ===================================================================== */}
      {activeModule === 'leaves' && (
        <div className="space-y-5">
          {/* Leave KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
              <div className="flex items-center justify-between text-xs text-[#6b6b6b]">
                <span>On Leave Today</span>
                <Users className="h-4 w-4 text-[#85CED1]" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                {leaveStats.onLeaveTodayCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
              <div className="flex items-center justify-between text-xs text-[#6b6b6b]">
                <span>Approved Leaves (Month)</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
                {leaveStats.approvedCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
              <div className="flex items-center justify-between text-xs text-[#6b6b6b]">
                <span>Pending Requests</span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-amber-600 dark:text-amber-400">
                {leaveStats.pendingCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
              <div className="flex items-center justify-between text-xs text-[#6b6b6b]">
                <span>Total Leave Days (Month)</span>
                <CalendarIcon className="h-4 w-4 text-purple-500" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                {leaveStats.totalApprovedDays} day(s)
              </p>
            </div>
          </div>

          {/* Calendar Controls & Filters */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215] lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = shiftMonth(calendarMonth, -1);
                  setCalendarMonth(next);
                  setSelectedCalendarDate(next === getCurrentMonthStr() ? today : `${next}-01`);
                }}
                className="rounded-xl border border-[#E3EAEA] p-2 hover:bg-[#F4F7F7] dark:border-[#26262e] dark:hover:bg-[#1a1a20]"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[150px] text-center font-serif text-lg font-medium text-[#0b0b0b] dark:text-[#f4f4f6]">
                {formatMonthLabel(calendarMonth)}
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = shiftMonth(calendarMonth, 1);
                  setCalendarMonth(next);
                  setSelectedCalendarDate(next === getCurrentMonthStr() ? today : `${next}-01`);
                }}
                className="rounded-xl border border-[#E3EAEA] p-2 hover:bg-[#F4F7F7] dark:border-[#26262e] dark:hover:bg-[#1a1a20]"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalendarMonth(getCurrentMonthStr());
                  setSelectedCalendarDate(today);
                }}
                className="rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-1.5 text-xs font-medium dark:border-[#26262e] dark:bg-[#1a1a20]"
              >
                Today
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={leaveEmpFilter}
                onChange={(e) => setLeaveEmpFilter(e.target.value)}
                aria-label="Filter by Employee ID"
                className="rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-xs text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
              >
                <option value="ALL">All Employees (empId)</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp.empId}>
                    {emp.empId} — {emp.fullName}
                  </option>
                ))}
              </select>
              <select
                value={leaveStatusFilter}
                onChange={(e) => setLeaveStatusFilter(e.target.value)}
                aria-label="Filter by leave status"
                className="rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-xs text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
              >
                <option value="All">All Statuses</option>
                {LEAVE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => openAddLeave(selectedCalendarDate)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b0b0b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1f2937] dark:bg-[#85CED1] dark:text-[#0C241B]"
              >
                <Plus className="h-4 w-4" />
                Add Leave Note
              </button>
            </div>
          </div>

          {/* Calendar Grid + Selected Date Detail */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* Monthly Calendar Grid */}
            <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215] xl:col-span-8">
              {leaveLoading ? (
                <div className="flex min-h-[320px] items-center justify-center">
                  <HydraHaloLoader label="Loading leave calendar" />
                </div>
              ) : (
                <div>
                  <div className="grid grid-cols-7 gap-1.5 pb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[#6b6b6b]">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarDays.map((cell, idx) => {
                      if (!cell.dateStr) {
                        return (
                          <div
                            key={`empty-${idx}`}
                            className="min-h-[86px] rounded-xl bg-[#F9FBFB]/50 dark:bg-[#16161b]/40"
                          />
                        );
                      }
                      const dayLeaves = leavesByDate.get(cell.dateStr) || [];
                      const isSelected = cell.dateStr === selectedCalendarDate;
                      const isToday = cell.dateStr === today;

                      return (
                        <div
                          key={cell.dateStr}
                          onClick={() => setSelectedCalendarDate(cell.dateStr!)}
                          className={`min-h-[86px] cursor-pointer rounded-xl border p-1.5 transition-all ${
                            isSelected
                              ? 'border-[#0b0b0b] bg-[#F4F7F7] ring-1 ring-[#0b0b0b] dark:border-[#85CED1] dark:bg-[#1a2424] dark:ring-[#85CED1]'
                              : 'border-[#E3EAEA] hover:border-[#85CED1] dark:border-[#26262e]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                                isToday
                                  ? 'bg-[#85CED1] text-[#0C241B]'
                                  : 'text-[#0b0b0b] dark:text-[#f4f4f6]'
                              }`}
                            >
                              {cell.dayNum}
                            </span>
                            {dayLeaves.length > 0 && (
                              <span className="rounded-full bg-[#0b0b0b]/10 px-1.5 text-[10px] font-semibold text-[#0b0b0b] dark:bg-white/10 dark:text-[#f4f4f6]">
                                {dayLeaves.length}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 space-y-1">
                            {dayLeaves.slice(0, 2).map((lv) => (
                              <div
                                key={`${cell.dateStr}-${lv._id}`}
                                title={`${lv.empId} • ${lv.employeeName} (${lv.totalDays}d) - ${lv.leaveType}`}
                                className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium border ${LEAVE_STATUS_BADGE[lv.status]}`}
                              >
                                {lv.empId} • {lv.employeeName.split(' ')[0]} ({lv.totalDays}d)
                              </div>
                            ))}
                            {dayLeaves.length > 2 && (
                              <div className="text-[10px] font-medium text-[#6b6b6b]">
                                +{dayLeaves.length - 2} more
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Selected Date Sidebar Panel */}
            <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215] xl:col-span-4">
              <div className="flex items-center justify-between border-b border-[#E3EAEA] pb-3 dark:border-[#26262e]">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#6b6b6b]">
                    Selected Date
                  </p>
                  <h3 className="font-serif text-lg font-medium text-[#0b0b0b] dark:text-[#f4f4f6]">
                    {selectedCalendarDate}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => openAddLeave(selectedCalendarDate)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#85CED1] px-3 py-1.5 text-xs font-semibold text-[#0C241B] hover:bg-[#6FBEC2]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Leave
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {selectedDateLeaves.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#6b6b6b]">
                    No employees on leave on {selectedCalendarDate}.
                  </p>
                ) : (
                  selectedDateLeaves.map((lv) => (
                    <div
                      key={lv._id}
                      className="rounded-xl border border-[#E3EAEA] bg-[#F9FBFB] p-3 text-xs dark:border-[#26262e] dark:bg-[#1a1a20]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="rounded bg-[#85CED1]/25 px-2 py-0.5 font-mono text-[11px] font-bold text-[#0C241B] dark:text-[#85CED1]">
                            {lv.empId}
                          </span>
                          <p className="mt-1 text-sm font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                            {lv.employeeName}
                          </p>
                          <p className="text-[11px] text-[#6b6b6b]">
                            {lv.department} • {lv.leaveType}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${LEAVE_STATUS_BADGE[lv.status]}`}
                        >
                          {lv.status}
                        </span>
                      </div>

                      <div className="mt-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] dark:bg-[#121215]">
                        <span className="font-semibold">Period:</span> {lv.startDate} to {lv.endDate}{' '}
                        <span className="font-bold text-[#0C241B] dark:text-[#85CED1]">
                          ({lv.totalDays} day{lv.totalDays === 1 ? '' : 's'})
                        </span>
                      </div>

                      {lv.notes && (
                        <p className="mt-2 text-[11px] text-[#3d4a4a] dark:text-[#b4b4be]">
                          Note: {lv.notes}
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-end gap-1.5">
                        {lv.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleQuickLeaveStatus(lv, 'Approved')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white"
                            >
                              <Check className="h-3 w-3" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickLeaveStatus(lv, 'Rejected')}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2 py-1 text-[10px] font-semibold text-white"
                            >
                              <Ban className="h-3 w-3" /> Reject
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditLeave(lv)}
                          className="rounded-lg border border-[#E3EAEA] p-1 text-[#0b0b0b] dark:border-[#26262e] dark:text-[#f4f4f6]"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLeave(lv)}
                          className="rounded-lg border border-[#E3EAEA] p-1 text-red-600 dark:border-[#26262e]"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* All Leave Records Table */}
          <div className="overflow-hidden rounded-2xl border border-[#E3EAEA] bg-white dark:border-[#26262e] dark:bg-[#121215]">
            <div className="flex flex-col gap-2 border-b border-[#E3EAEA] p-4 dark:border-[#26262e] sm:flex-row sm:items-center sm:justify-between">
              <h3 className="font-serif text-lg text-[#0b0b0b] dark:text-[#f4f4f6]">
                Leave Notes &amp; Period Log ({formatMonthLabel(calendarMonth)})
              </h3>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9aa5a5]" />
                <input
                  type="text"
                  value={leaveSearch}
                  onChange={(e) => setLeaveSearch(e.target.value)}
                  placeholder="Search empId, name, note..."
                  className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] py-1.5 pl-8 pr-3 text-xs dark:border-[#26262e] dark:bg-[#1a1a20]"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-[#E3EAEA] bg-[#F4F7F7] text-[11px] uppercase tracking-wider text-[#6b6b6b] dark:border-[#26262e] dark:bg-[#1a1a20]">
                  <tr>
                    <th className="px-4 py-3">Emp ID</th>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Leave Type</th>
                    <th className="px-4 py-3">Leave Period (Dates)</th>
                    <th className="px-4 py-3">Period Days</th>
                    <th className="px-4 py-3">Leave Note</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3EAEA] dark:divide-[#26262e]">
                  {filteredLeaves.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-[#6b6b6b]">
                        No leave records for {formatMonthLabel(calendarMonth)}.
                      </td>
                    </tr>
                  ) : (
                    filteredLeaves.map((lv) => (
                      <tr key={lv._id} className="hover:bg-[#F9FBFB] dark:hover:bg-[#18181d]">
                        <td className="px-4 py-3 font-mono font-bold text-[#0C241B] dark:text-[#85CED1]">
                          {lv.empId}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                            {lv.employeeName}
                          </p>
                          <p className="text-[11px] text-[#6b6b6b]">{lv.department}</p>
                        </td>
                        <td className="px-4 py-3">{lv.leaveType}</td>
                        <td className="px-4 py-3 font-medium">
                          {lv.startDate} → {lv.endDate}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                          {lv.totalDays} day{lv.totalDays === 1 ? '' : 's'}
                        </td>
                        <td className="max-w-[220px] truncate px-4 py-3 text-[#6b6b6b]">
                          {lv.notes || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${LEAVE_STATUS_BADGE[lv.status]}`}
                          >
                            {lv.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditLeave(lv)}
                              className="rounded-lg border border-[#E3EAEA] p-1.5 dark:border-[#26262e]"
                              title="Edit Leave"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLeave(lv)}
                              className="rounded-lg border border-[#E3EAEA] p-1.5 text-red-600 dark:border-[#26262e]"
                              title="Delete Leave"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 1: ONBOARD / EDIT EMPLOYEE
         ===================================================================== */}
      {empModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E3EAEA] bg-white p-6 shadow-2xl dark:border-[#26262e] dark:bg-[#121215]">
            <div className="flex items-center justify-between border-b border-[#E3EAEA] pb-4 dark:border-[#26262e]">
              <div>
                <h3 className="font-serif text-xl text-[#0b0b0b] dark:text-[#f4f4f6]">
                  {editingEmp ? `Edit Employee (${editingEmp.empId})` : 'Onboard New Employee'}
                </h3>
                <p className="text-xs text-[#6b6b6b]">
                  Assign a custom Employee ID (`empId`) and record onboarding details &amp; checklist.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmpModalOpen(false)}
                className="rounded-lg p-1.5 text-[#6b6b6b] hover:bg-[#F4F7F7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployee} className="mt-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                    Custom Employee ID (empId) *
                  </label>
                  <input
                    required
                    type="text"
                    value={empForm.empId}
                    onChange={(e) => setEmpForm({ ...empForm, empId: e.target.value.toUpperCase() })}
                    placeholder="e.g., HYD-EMP-101"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 font-mono font-bold uppercase dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={empForm.fullName}
                    onChange={(e) => setEmpForm({ ...empForm, fullName: e.target.value })}
                    placeholder="e.g., Aarav Mehta"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="text"
                    value={empForm.phone}
                    onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Email
                  </label>
                  <input
                    type="email"
                    value={empForm.email || ''}
                    onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                    placeholder="employee@hydra24n.com"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Department
                  </label>
                  <select
                    value={empForm.department}
                    onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Designation / Role
                  </label>
                  <input
                    type="text"
                    value={empForm.designation || ''}
                    onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
                    placeholder="e.g., Store Sales Manager"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Employment Type
                  </label>
                  <select
                    value={empForm.employmentType}
                    onChange={(e) =>
                      setEmpForm({ ...empForm, employmentType: e.target.value as EmploymentType })
                    }
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  >
                    {EMPLOYMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Joining Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={empForm.joiningDate}
                    onChange={(e) => setEmpForm({ ...empForm, joiningDate: e.target.value })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Assigned Store / Sale No
                  </label>
                  <input
                    type="text"
                    value={empForm.assignedStoreNo || ''}
                    onChange={(e) =>
                      setEmpForm({ ...empForm, assignedStoreNo: e.target.value.toUpperCase() })
                    }
                    placeholder="Optional (e.g., STORE-01)"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 uppercase dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Work Location
                  </label>
                  <input
                    type="text"
                    value={empForm.workLocation || ''}
                    onChange={(e) => setEmpForm({ ...empForm, workLocation: e.target.value })}
                    placeholder="e.g., Mumbai HQ / Pune Store"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={empForm.monthlySalary || 0}
                    onChange={(e) =>
                      setEmpForm({ ...empForm, monthlySalary: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Onboarding Status
                  </label>
                  <select
                    value={empForm.onboardingStatus}
                    onChange={(e) =>
                      setEmpForm({
                        ...empForm,
                        onboardingStatus: e.target.value as OnboardingStatus,
                      })
                    }
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  >
                    {ONBOARDING_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Onboarding Checklist */}
              <div className="rounded-xl border border-[#E3EAEA] bg-[#F9FBFB] p-3.5 dark:border-[#26262e] dark:bg-[#1a1a20]">
                <p className="mb-2 font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                  Onboarding Checklist
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { key: 'idVerified', label: 'ID Verified' },
                    { key: 'offerSigned', label: 'Offer Signed' },
                    { key: 'bankDetailsSubmitted', label: 'Bank / PAN Submitted' },
                    { key: 'portalAccessGranted', label: 'Portal Access' },
                  ].map((item) => {
                    const checked = Boolean(
                      empForm.onboardingChecklist?.[item.key as keyof typeof empForm.onboardingChecklist]
                    );
                    return (
                      <label
                        key={item.key}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E3EAEA] bg-white px-2.5 py-2 dark:border-[#26262e] dark:bg-[#121215]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setEmpForm({
                              ...empForm,
                              onboardingChecklist: {
                                idVerified: Boolean(empForm.onboardingChecklist?.idVerified),
                                offerSigned: Boolean(empForm.onboardingChecklist?.offerSigned),
                                bankDetailsSubmitted: Boolean(
                                  empForm.onboardingChecklist?.bankDetailsSubmitted
                                ),
                                portalAccessGranted: Boolean(
                                  empForm.onboardingChecklist?.portalAccessGranted
                                ),
                                [item.key]: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Emergency Contact Name
                  </label>
                  <input
                    type="text"
                    value={empForm.emergencyContactName || ''}
                    onChange={(e) =>
                      setEmpForm({ ...empForm, emergencyContactName: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Emergency Contact Phone
                  </label>
                  <input
                    type="text"
                    value={empForm.emergencyContactPhone || ''}
                    onChange={(e) =>
                      setEmpForm({ ...empForm, emergencyContactPhone: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                  Address / Notes
                </label>
                <textarea
                  rows={2}
                  value={empForm.notes || ''}
                  onChange={(e) => setEmpForm({ ...empForm, notes: e.target.value })}
                  placeholder="Onboarding notes, documents, address..."
                  className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#E3EAEA] pt-4 dark:border-[#26262e]">
                <button
                  type="button"
                  onClick={() => setEmpModalOpen(false)}
                  className="rounded-xl border border-[#E3EAEA] px-4 py-2 font-medium dark:border-[#26262e]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEmp}
                  className="rounded-xl bg-[#0b0b0b] px-5 py-2 font-semibold text-white dark:bg-[#85CED1] dark:text-[#0C241B]"
                >
                  {savingEmp ? 'Saving...' : editingEmp ? 'Update Employee' : 'Onboard Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 2: ADD / EDIT LEAVE NOTE (empId + Period Dates + Total Days)
         ===================================================================== */}
      {leaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#E3EAEA] bg-white p-6 shadow-2xl dark:border-[#26262e] dark:bg-[#121215]">
            <div className="flex items-center justify-between border-b border-[#E3EAEA] pb-4 dark:border-[#26262e]">
              <div>
                <h3 className="font-serif text-xl text-[#0b0b0b] dark:text-[#f4f4f6]">
                  {editingLeave ? `Edit Leave (${editingLeave.empId})` : 'Record Leave Note'}
                </h3>
                <p className="text-xs text-[#6b6b6b]">
                  Select Employee ID (`empId`), leave dates, and number of days in period.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLeaveModalOpen(false)}
                className="rounded-lg p-1.5 text-[#6b6b6b] hover:bg-[#F4F7F7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLeave} className="mt-5 space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                  Employee ID (empId) *
                </label>
                <select
                  required
                  value={leaveForm.empId}
                  onChange={(e) => setLeaveForm({ ...leaveForm, empId: e.target.value })}
                  className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2.5 dark:border-[#26262e] dark:bg-[#1a1a20]"
                >
                  <option value="">Select Employee ID</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp.empId}>
                      {emp.empId} — {emp.fullName} ({emp.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Leave Type
                  </label>
                  <select
                    value={leaveForm.leaveType}
                    onChange={(e) =>
                      handleLeaveDateOrTypeChange({ leaveType: e.target.value as LeaveType })
                    }
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  >
                    {LEAVE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Status
                  </label>
                  <select
                    value={leaveForm.status}
                    onChange={(e) =>
                      setLeaveForm({ ...leaveForm, status: e.target.value as LeaveStatus })
                    }
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  >
                    {LEAVE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Start Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={leaveForm.startDate}
                    onChange={(e) => handleLeaveDateOrTypeChange({ startDate: e.target.value })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    End Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={leaveForm.endDate}
                    min={leaveForm.startDate}
                    onChange={(e) => handleLeaveDateOrTypeChange({ endDate: e.target.value })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                  Number of Days (Period) *
                </label>
                <input
                  required
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={leaveForm.totalDays || 1}
                  onChange={(e) => setLeaveForm({ ...leaveForm, totalDays: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 font-semibold dark:border-[#26262e] dark:bg-[#1a1a20]"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                  Leave Note / Reason
                </label>
                <textarea
                  rows={2}
                  value={leaveForm.notes || ''}
                  onChange={(e) => setLeaveForm({ ...leaveForm, notes: e.target.value })}
                  placeholder="Reason or handover note for this leave..."
                  className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#E3EAEA] pt-4 dark:border-[#26262e]">
                <button
                  type="button"
                  onClick={() => setLeaveModalOpen(false)}
                  className="rounded-xl border border-[#E3EAEA] px-4 py-2 font-medium dark:border-[#26262e]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLeave}
                  className="rounded-xl bg-[#0b0b0b] px-5 py-2 font-semibold text-white dark:bg-[#85CED1] dark:text-[#0C241B]"
                >
                  {savingLeave ? 'Saving...' : editingLeave ? 'Update Leave' : 'Save Leave'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeLifecyclePage;
