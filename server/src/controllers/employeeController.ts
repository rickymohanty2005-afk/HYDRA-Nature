import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/auth';
import { EmployeeModel } from '../models/Employee';
import { EmployeeLeaveModel } from '../models/EmployeeLeave';
import { ApiError } from '../utils/apiError';

const getTodayISODate = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const calculateInclusiveDays = (startDate: string, endDate: string, leaveType?: string): number => {
  if (leaveType === 'Half Day' && startDate === endDate) {
    return 0.5;
  }
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return 0;
  }
  const diffMs = end.getTime() - start.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
};

/* ============================================================================
 * MODULE 1: EMPLOYEE ONBOARDING (Custom empId + Details)
 * ============================================================================ */

/**
 * GET /api/admin/employees
 * Admin only: List all employees with onboarding stats and leave counts
 */
export const getAllEmployees = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const filter: Record<string, any> = {};
    if (req.query.department && req.query.department !== 'All') {
      filter.department = String(req.query.department);
    }
    if (req.query.onboardingStatus && req.query.onboardingStatus !== 'All') {
      filter.onboardingStatus = String(req.query.onboardingStatus);
    }
    if (req.query.search && String(req.query.search).trim()) {
      const regex = new RegExp(
        String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      filter.$or = [
        { empId: regex },
        { fullName: regex },
        { email: regex },
        { phone: regex },
        { department: regex },
        { designation: regex },
        { assignedStoreNo: regex },
      ];
    }

    const [allEmployees, employees, leaveAgg] = await Promise.all([
      EmployeeModel.find().lean(),
      EmployeeModel.find(filter).sort({ createdAt: -1 }).lean(),
      EmployeeLeaveModel.aggregate([
        { $match: { status: 'Approved' } },
        {
          $group: {
            _id: '$empId',
            approvedLeaveCount: { $sum: 1 },
            approvedLeaveDays: { $sum: '$totalDays' },
          },
        },
      ]),
    ]);

    const leaveMap = new Map<string, { approvedLeaveCount: number; approvedLeaveDays: number }>();
    for (const row of leaveAgg) {
      leaveMap.set(String(row._id), {
        approvedLeaveCount: row.approvedLeaveCount || 0,
        approvedLeaveDays: row.approvedLeaveDays || 0,
      });
    }

    const enriched = employees.map((emp) => ({
      ...emp,
      leaveSummary: leaveMap.get(emp.empId) || {
        approvedLeaveCount: 0,
        approvedLeaveDays: 0,
      },
    }));

    const stats = {
      totalEmployees: allEmployees.length,
      activeCount: allEmployees.filter(
        (e) => e.onboardingStatus === 'Active' || e.onboardingStatus === 'Completed'
      ).length,
      onboardingInProgressCount: allEmployees.filter(
        (e) => e.onboardingStatus === 'Pending' || e.onboardingStatus === 'In Progress'
      ).length,
      exitedCount: allEmployees.filter(
        (e) => e.onboardingStatus === 'Exited' || e.onboardingStatus === 'On Notice'
      ).length,
    };

    res.status(200).json({
      success: true,
      data: {
        employees: enriched,
        stats,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/employees
 * Admin only: Onboard a new employee with a custom empId and full details
 */
export const createEmployee = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      empId,
      fullName,
      email = '',
      phone,
      department = 'Sales',
      designation = 'Executive',
      employmentType = 'Full-Time',
      joiningDate,
      workLocation = '',
      assignedStoreNo = '',
      monthlySalary = 0,
      address = '',
      emergencyContactName = '',
      emergencyContactPhone = '',
      onboardingStatus = 'In Progress',
      onboardingChecklist,
      notes = '',
    } = req.body;

    if (!empId || !String(empId).trim()) {
      return next(new ApiError('Custom Employee ID (empId) is required', 400));
    }
    if (!fullName || !String(fullName).trim()) {
      return next(new ApiError('Employee full name is required', 400));
    }
    if (!phone || !String(phone).trim()) {
      return next(new ApiError('Phone number is required', 400));
    }
    if (!joiningDate || !String(joiningDate).trim()) {
      return next(new ApiError('Joining date is required', 400));
    }

    const cleanEmpId = String(empId).trim().toUpperCase();
    const existing = await EmployeeModel.findOne({ empId: cleanEmpId }).lean();
    if (existing) {
      return next(new ApiError(`Employee ID "${cleanEmpId}" already exists`, 400));
    }

    const employee = await EmployeeModel.create({
      empId: cleanEmpId,
      fullName: String(fullName).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone).trim(),
      department: String(department).trim() || 'Sales',
      designation: String(designation).trim() || 'Executive',
      employmentType,
      joiningDate: String(joiningDate).trim(),
      workLocation: String(workLocation).trim(),
      assignedStoreNo: String(assignedStoreNo).trim().toUpperCase(),
      monthlySalary: Math.max(0, Number(monthlySalary) || 0),
      address: String(address).trim(),
      emergencyContactName: String(emergencyContactName).trim(),
      emergencyContactPhone: String(emergencyContactPhone).trim(),
      onboardingStatus,
      onboardingChecklist: {
        idVerified: Boolean(onboardingChecklist?.idVerified),
        offerSigned: Boolean(onboardingChecklist?.offerSigned),
        bankDetailsSubmitted: Boolean(onboardingChecklist?.bankDetailsSubmitted),
        portalAccessGranted: Boolean(onboardingChecklist?.portalAccessGranted),
      },
      notes: String(notes).trim(),
    });

    res.status(201).json({
      success: true,
      message: `Employee ${employee.empId} (${employee.fullName}) onboarded`,
      data: employee,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/employees/:id
 * Admin only: Update employee onboarding details & checklist
 */
export const updateEmployee = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid employee record ID', 400));
    }

    const existing = await EmployeeModel.findById(id);
    if (!existing) {
      return next(new ApiError('Employee not found', 404));
    }

    const prevEmpId = existing.empId;
    if (req.body.empId !== undefined) {
      const cleanEmpId = String(req.body.empId).trim().toUpperCase();
      if (!cleanEmpId) {
        return next(new ApiError('Employee ID cannot be empty', 400));
      }
      if (cleanEmpId !== prevEmpId) {
        const duplicate = await EmployeeModel.findOne({ empId: cleanEmpId }).lean();
        if (duplicate) {
          return next(new ApiError(`Employee ID "${cleanEmpId}" already exists`, 400));
        }
        existing.empId = cleanEmpId;
      }
    }

    const stringFields = [
      'fullName',
      'email',
      'phone',
      'department',
      'designation',
      'employmentType',
      'joiningDate',
      'workLocation',
      'assignedStoreNo',
      'address',
      'emergencyContactName',
      'emergencyContactPhone',
      'onboardingStatus',
      'notes',
    ] as const;

    for (const field of stringFields) {
      if (req.body[field] !== undefined) {
        let val = String(req.body[field]).trim();
        if (field === 'email') val = val.toLowerCase();
        if (field === 'assignedStoreNo') val = val.toUpperCase();
        (existing as any)[field] = val;
      }
    }

    if (req.body.monthlySalary !== undefined) {
      existing.monthlySalary = Math.max(0, Number(req.body.monthlySalary) || 0);
    }
    if (req.body.onboardingChecklist) {
      existing.onboardingChecklist = {
        idVerified: Boolean(req.body.onboardingChecklist.idVerified),
        offerSigned: Boolean(req.body.onboardingChecklist.offerSigned),
        bankDetailsSubmitted: Boolean(req.body.onboardingChecklist.bankDetailsSubmitted),
        portalAccessGranted: Boolean(req.body.onboardingChecklist.portalAccessGranted),
      };
    }

    await existing.save();

    // Keep denormalized leave snapshots in sync
    await EmployeeLeaveModel.updateMany(
      { employee: existing._id },
      {
        $set: {
          empId: existing.empId,
          employeeName: existing.fullName,
          department: existing.department,
          designation: existing.designation,
        },
      }
    );

    res.status(200).json({
      success: true,
      message: `Employee ${existing.empId} updated`,
      data: existing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/admin/employees/:id
 * Admin only: Delete employee and their leave records
 */
export const deleteEmployee = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid employee record ID', 400));
    }

    const employee = await EmployeeModel.findByIdAndDelete(id);
    if (!employee) {
      return next(new ApiError('Employee not found', 404));
    }

    await EmployeeLeaveModel.deleteMany({ employee: employee._id });

    res.status(200).json({
      success: true,
      message: `Employee ${employee.empId} deleted`,
    });
  } catch (error) {
    next(error);
  }
};

/* ============================================================================
 * MODULE 2: LEAVE MANAGEMENT (Calendar-Wise + empId Period Tracking)
 * ============================================================================ */

/**
 * GET /api/admin/employees/leaves
 * Admin only: List leave records (supports ?month=YYYY-MM, ?empId=, ?status=, ?search=)
 */
export const getAllLeaves = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const filter: Record<string, any> = {};

    if (req.query.empId && req.query.empId !== 'ALL') {
      filter.empId = String(req.query.empId).trim().toUpperCase();
    }
    if (req.query.status && req.query.status !== 'All') {
      filter.status = String(req.query.status);
    }
    if (req.query.leaveType && req.query.leaveType !== 'All') {
      filter.leaveType = String(req.query.leaveType);
    }
    if (req.query.month && /^\d{4}-\d{2}$/.test(String(req.query.month))) {
      const monthStr = String(req.query.month);
      const monthStart = `${monthStr}-01`;
      const monthEnd = `${monthStr}-31`;
      // Any leave overlapping with this calendar month
      filter.startDate = { $lte: monthEnd };
      filter.endDate = { $gte: monthStart };
    }
    if (req.query.search && String(req.query.search).trim()) {
      const regex = new RegExp(
        String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      filter.$or = [
        { empId: regex },
        { employeeName: regex },
        { department: regex },
        { leaveType: regex },
        { notes: regex },
      ];
    }

    const today = getTodayISODate();
    const [allLeaves, filteredLeaves] = await Promise.all([
      EmployeeLeaveModel.find().lean(),
      EmployeeLeaveModel.find(filter).sort({ startDate: -1, createdAt: -1 }).lean(),
    ]);

    const onLeaveTodayCount = allLeaves.filter(
      (l) => l.status === 'Approved' && l.startDate <= today && l.endDate >= today
    ).length;

    const totalLeaveDays = filteredLeaves
      .filter((l) => l.status === 'Approved')
      .reduce((sum, l) => sum + (Number(l.totalDays) || 0), 0);

    res.status(200).json({
      success: true,
      data: {
        leaves: filteredLeaves,
        stats: {
          totalRecords: filteredLeaves.length,
          approvedCount: filteredLeaves.filter((l) => l.status === 'Approved').length,
          pendingCount: filteredLeaves.filter((l) => l.status === 'Pending').length,
          totalApprovedDays: Math.round(totalLeaveDays * 10) / 10,
          onLeaveTodayCount,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/employees/leaves
 * Admin only: Record a leave note for an employee by empId with startDate, endDate, and period days
 */
export const createLeave = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) return next(new ApiError('Unauthorized', 401));

    const {
      empId,
      leaveType = 'Casual Leave',
      startDate,
      endDate,
      totalDays,
      status = 'Approved',
      notes = '',
    } = req.body;

    if (!empId || !String(empId).trim()) {
      return next(new ApiError('Employee ID (empId) is required', 400));
    }
    if (!startDate || !endDate) {
      return next(new ApiError('Leave start date and end date are required', 400));
    }

    const cleanEmpId = String(empId).trim().toUpperCase();
    const employee = await EmployeeModel.findOne({ empId: cleanEmpId }).lean();
    if (!employee) {
      return next(new ApiError(`Employee with ID "${cleanEmpId}" not found`, 404));
    }

    const sDate = String(startDate).trim();
    const eDate = String(endDate).trim();
    const computedDays = calculateInclusiveDays(sDate, eDate, leaveType);
    if (computedDays <= 0) {
      return next(new ApiError('End date must be on or after start date', 400));
    }

    const finalDays =
      totalDays !== undefined && Number(totalDays) > 0 ? Number(totalDays) : computedDays;

    const leave = await EmployeeLeaveModel.create({
      employee: employee._id,
      empId: employee.empId,
      employeeName: employee.fullName,
      department: employee.department,
      designation: employee.designation,
      leaveType,
      startDate: sDate,
      endDate: eDate,
      totalDays: finalDays,
      status,
      notes: String(notes).trim(),
      createdBy: user._id,
      createdByName: user.name || 'Admin',
    });

    res.status(201).json({
      success: true,
      message: `Leave recorded for ${employee.empId} (${finalDays} day${finalDays === 1 ? '' : 's'})`,
      data: leave,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/employees/leaves/:id
 * Admin only: Update leave period, status, type, or notes
 */
export const updateLeave = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid leave record ID', 400));
    }

    const existing = await EmployeeLeaveModel.findById(id);
    if (!existing) {
      return next(new ApiError('Leave record not found', 404));
    }

    if (req.body.empId) {
      const cleanEmpId = String(req.body.empId).trim().toUpperCase();
      if (cleanEmpId !== existing.empId) {
        const employee = await EmployeeModel.findOne({ empId: cleanEmpId }).lean();
        if (!employee) {
          return next(new ApiError(`Employee with ID "${cleanEmpId}" not found`, 404));
        }
        existing.employee = employee._id as mongoose.Types.ObjectId;
        existing.empId = employee.empId;
        existing.employeeName = employee.fullName;
        existing.department = employee.department;
        existing.designation = employee.designation;
      }
    }

    const nextType = req.body.leaveType || existing.leaveType;
    const nextStart = req.body.startDate ? String(req.body.startDate).trim() : existing.startDate;
    const nextEnd = req.body.endDate ? String(req.body.endDate).trim() : existing.endDate;

    const computedDays = calculateInclusiveDays(nextStart, nextEnd, nextType);
    if (computedDays <= 0) {
      return next(new ApiError('End date must be on or after start date', 400));
    }

    existing.leaveType = nextType;
    existing.startDate = nextStart;
    existing.endDate = nextEnd;
    existing.totalDays =
      req.body.totalDays !== undefined && Number(req.body.totalDays) > 0
        ? Number(req.body.totalDays)
        : computedDays;

    if (req.body.status) existing.status = req.body.status;
    if (req.body.notes !== undefined) existing.notes = String(req.body.notes).trim();

    await existing.save();

    res.status(200).json({
      success: true,
      message: `Leave updated for ${existing.empId}`,
      data: existing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/admin/employees/leaves/:id
 * Admin only: Delete a leave record
 */
export const deleteLeave = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid leave record ID', 400));
    }

    const leave = await EmployeeLeaveModel.findByIdAndDelete(id);
    if (!leave) {
      return next(new ApiError('Leave record not found', 404));
    }

    res.status(200).json({
      success: true,
      message: `Leave record deleted for ${leave.empId}`,
    });
  } catch (error) {
    next(error);
  }
};
