import mongoose, { Document, Schema } from 'mongoose';

export type LeaveType =
  | 'Casual Leave'
  | 'Sick Leave'
  | 'Earned / Paid Leave'
  | 'Half Day'
  | 'Unpaid / LWP'
  | 'Emergency'
  | 'Other';

export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface IEmployeeLeave extends Document {
  employee: mongoose.Types.ObjectId;
  empId: string;
  employeeName: string;
  department: string;
  designation: string;
  leaveType: LeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  totalDays: number;
  status: LeaveStatus;
  notes: string;
  createdBy: mongoose.Types.ObjectId;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

const EmployeeLeaveSchema = new Schema<IEmployeeLeave>(
  {
    employee: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    empId: {
      type: String,
      required: [true, 'Employee ID is required'],
      trim: true,
      uppercase: true,
      index: true,
    },
    employeeName: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      default: '',
      trim: true,
    },
    designation: {
      type: String,
      default: '',
      trim: true,
    },
    leaveType: {
      type: String,
      enum: [
        'Casual Leave',
        'Sick Leave',
        'Earned / Paid Leave',
        'Half Day',
        'Unpaid / LWP',
        'Emergency',
        'Other',
      ],
      default: 'Casual Leave',
    },
    startDate: {
      type: String,
      required: [true, 'Leave start date is required'],
      trim: true,
      index: true,
    },
    endDate: {
      type: String,
      required: [true, 'Leave end date is required'],
      trim: true,
      index: true,
    },
    totalDays: {
      type: Number,
      required: true,
      min: 0.5,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
      default: 'Approved',
      index: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdByName: {
      type: String,
      default: 'Admin',
      trim: true,
    },
  },
  { timestamps: true }
);

EmployeeLeaveSchema.index({ startDate: 1, endDate: 1 });
EmployeeLeaveSchema.index({ empId: 1, startDate: -1 });

export const EmployeeLeaveModel = mongoose.model<IEmployeeLeave>(
  'EmployeeLeave',
  EmployeeLeaveSchema
);
