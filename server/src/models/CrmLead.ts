import mongoose, { Document, Schema } from 'mongoose';

export type CrmLeadStatus =
  | 'New'
  | 'Contacted'
  | 'Follow-up Scheduled'
  | 'Meeting Scheduled'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Converted'
  | 'Lost';

export type CrmLeadType =
  | 'Retail Customer'
  | 'Salon / Spa'
  | 'Clinic / Dermatologist'
  | 'Distributor / Wholesale'
  | 'Corporate Gifting'
  | 'VIP Client'
  | 'Other';

export type CrmMeetingType =
  | 'None'
  | 'In-Person'
  | 'Store Visit'
  | 'Phone Call'
  | 'Video Call'
  | 'Product Demo';

export type CrmLeadSource =
  | 'Walk-in'
  | 'Phone Inquiry'
  | 'Instagram / Social'
  | 'Website'
  | 'Referral'
  | 'Field Visit'
  | 'Event / Expo'
  | 'Other';

export type CrmPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface ICrmFollowUpLog {
  _id?: mongoose.Types.ObjectId;
  date: string;
  actionType: 'Follow-up' | 'Meeting' | 'Call' | 'Note' | 'Status Change';
  meetingType?: CrmMeetingType;
  notes: string;
  outcome?: string;
  nextFollowUpDate?: string;
  loggedBy: mongoose.Types.ObjectId;
  loggedByName: string;
  createdAt?: Date;
}

export interface ICrmLead extends Document {
  leadCode: string;
  storeId: mongoose.Types.ObjectId;
  storeNo: string;
  storeName: string;
  managerUserId: mongoose.Types.ObjectId;
  managerName: string;

  // Lead details
  leadName: string;
  companyOrSalonName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  leadSource: CrmLeadSource;
  leadType: CrmLeadType;
  interestedProducts: string;
  estimatedValue: number;
  priority: CrmPriority;
  status: CrmLeadStatus;
  leadDetails: string;

  // Follow-up & Meeting scheduling
  followUpDate: string;
  followUpTime: string;
  followUpNotes: string;
  meetingScheduledDate: string;
  meetingScheduledTime: string;
  meetingType: CrmMeetingType;
  meetingLocationOrLink: string;
  meetingNotes: string;

  followUpHistory: ICrmFollowUpLog[];
  createdAt: Date;
  updatedAt: Date;
}

const CrmFollowUpLogSchema = new Schema<ICrmFollowUpLog>(
  {
    date: { type: String, required: true, trim: true },
    actionType: {
      type: String,
      enum: ['Follow-up', 'Meeting', 'Call', 'Note', 'Status Change'],
      default: 'Follow-up',
    },
    meetingType: {
      type: String,
      enum: ['None', 'In-Person', 'Store Visit', 'Phone Call', 'Video Call', 'Product Demo'],
      default: 'None',
    },
    notes: { type: String, required: true, trim: true },
    outcome: { type: String, default: '', trim: true },
    nextFollowUpDate: { type: String, default: '', trim: true },
    loggedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    loggedByName: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const CrmLeadSchema = new Schema<ICrmLead>(
  {
    leadCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    storeId: {
      type: Schema.Types.ObjectId,
      ref: 'SalesStore',
      required: true,
      index: true,
    },
    storeNo: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    storeName: {
      type: String,
      required: true,
      trim: true,
    },
    managerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    managerName: {
      type: String,
      required: true,
      trim: true,
    },

    // Lead details
    leadName: {
      type: String,
      required: [true, 'Lead / Contact name is required'],
      trim: true,
    },
    companyOrSalonName: {
      type: String,
      default: '',
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    email: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
    },
    city: {
      type: String,
      default: '',
      trim: true,
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    leadSource: {
      type: String,
      enum: [
        'Walk-in',
        'Phone Inquiry',
        'Instagram / Social',
        'Website',
        'Referral',
        'Field Visit',
        'Event / Expo',
        'Other',
      ],
      default: 'Walk-in',
    },
    leadType: {
      type: String,
      enum: [
        'Retail Customer',
        'Salon / Spa',
        'Clinic / Dermatologist',
        'Distributor / Wholesale',
        'Corporate Gifting',
        'VIP Client',
        'Other',
      ],
      default: 'Retail Customer',
    },
    interestedProducts: {
      type: String,
      default: '',
      trim: true,
    },
    estimatedValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: [
        'New',
        'Contacted',
        'Follow-up Scheduled',
        'Meeting Scheduled',
        'Proposal Sent',
        'Negotiation',
        'Converted',
        'Lost',
      ],
      default: 'New',
      index: true,
    },
    leadDetails: {
      type: String,
      default: '',
      trim: true,
    },

    // Follow-up & Meeting scheduling
    followUpDate: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    followUpTime: {
      type: String,
      default: '',
      trim: true,
    },
    followUpNotes: {
      type: String,
      default: '',
      trim: true,
    },
    meetingScheduledDate: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    meetingScheduledTime: {
      type: String,
      default: '',
      trim: true,
    },
    meetingType: {
      type: String,
      enum: ['None', 'In-Person', 'Store Visit', 'Phone Call', 'Video Call', 'Product Demo'],
      default: 'None',
    },
    meetingLocationOrLink: {
      type: String,
      default: '',
      trim: true,
    },
    meetingNotes: {
      type: String,
      default: '',
      trim: true,
    },

    followUpHistory: {
      type: [CrmFollowUpLogSchema],
      default: [],
    },
  },
  { timestamps: true }
);

CrmLeadSchema.index({ storeId: 1, createdAt: -1 });
CrmLeadSchema.index({ storeNo: 1, status: 1 });

export const CrmLeadModel = mongoose.model<ICrmLead>('CrmLead', CrmLeadSchema);
