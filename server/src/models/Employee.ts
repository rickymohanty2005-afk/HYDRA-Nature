import mongoose, { Document, Schema } from 'mongoose';

export type OnboardingStatus =
  | 'Pending'
  | 'In Progress'
  | 'Completed'
  | 'Active'
  | 'On Notice'
  | 'Exited';

export type EmploymentType = 'Full-Time' | 'Part-Time' | 'Contract' | 'Intern';

export interface IOnboardingChecklist {
  idVerified: boolean;
  offerSigned: boolean;
  bankDetailsSubmitted: boolean;
  portalAccessGranted: boolean;
}

export interface IEmployee extends Document {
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
  onboardingChecklist: IOnboardingChecklist;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const EmployeeSchema = new Schema<IEmployee>(
  {
    empId: {
      type: String,
      required: [true, 'Custom Employee ID (empId) is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    fullName: {
      type: String,
      required: [true, 'Employee full name is required'],
      trim: true,
    },
    email: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    department: {
      type: String,
      default: 'Sales',
      trim: true,
    },
    designation: {
      type: String,
      default: 'Executive',
      trim: true,
    },
    employmentType: {
      type: String,
      enum: ['Full-Time', 'Part-Time', 'Contract', 'Intern'],
      default: 'Full-Time',
    },
    joiningDate: {
      type: String,
      required: [true, 'Joining date is required'],
      trim: true,
    },
    workLocation: {
      type: String,
      default: '',
      trim: true,
    },
    assignedStoreNo: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
    },
    monthlySalary: {
      type: Number,
      default: 0,
      min: 0,
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    emergencyContactName: {
      type: String,
      default: '',
      trim: true,
    },
    emergencyContactPhone: {
      type: String,
      default: '',
      trim: true,
    },
    onboardingStatus: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed', 'Active', 'On Notice', 'Exited'],
      default: 'In Progress',
      index: true,
    },
    onboardingChecklist: {
      idVerified: { type: Boolean, default: false },
      offerSigned: { type: Boolean, default: false },
      bankDetailsSubmitted: { type: Boolean, default: false },
      portalAccessGranted: { type: Boolean, default: false },
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

EmployeeSchema.index({ department: 1, onboardingStatus: 1 });

export const EmployeeModel = mongoose.model<IEmployee>('Employee', EmployeeSchema);
