import { api } from './api';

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

export interface CrmFollowUpLog {
  _id?: string;
  date: string;
  actionType: 'Follow-up' | 'Meeting' | 'Call' | 'Note' | 'Status Change';
  meetingType?: CrmMeetingType;
  notes: string;
  outcome?: string;
  nextFollowUpDate?: string;
  loggedBy: string;
  loggedByName: string;
  createdAt?: string;
}

export interface CrmLead {
  _id: string;
  leadCode: string;
  storeId: string;
  storeNo: string;
  storeName: string;
  managerUserId: string;
  managerName: string;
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
  followUpDate: string;
  followUpTime: string;
  followUpNotes: string;
  meetingScheduledDate: string;
  meetingScheduledTime: string;
  meetingType: CrmMeetingType;
  meetingLocationOrLink: string;
  meetingNotes: string;
  followUpHistory: CrmFollowUpLog[];
  createdAt: string;
  updatedAt: string;
}

export interface CrmStats {
  totalLeads: number;
  activeLeads: number;
  convertedLeads: number;
  lostLeads: number;
  todayFollowUps: number;
  overdueFollowUps: number;
  upcomingFollowUps: number;
  todayMeetings: number;
  upcomingMeetings: number;
  totalPipelineValue: number;
  convertedValue: number;
}

export interface CrmStoreSummary {
  storeId: string;
  storeNo: string;
  storeName: string;
  location: string;
  managerName: string;
  managerEmail: string;
  isActive: boolean;
  stats: CrmStats;
}

export interface CrmLeadPayload {
  storeId?: string;
  leadName: string;
  companyOrSalonName?: string;
  phone: string;
  email?: string;
  city?: string;
  address?: string;
  leadSource?: CrmLeadSource;
  leadType?: CrmLeadType;
  interestedProducts?: string;
  estimatedValue?: number;
  priority?: CrmPriority;
  status?: CrmLeadStatus;
  leadDetails?: string;
  followUpDate?: string;
  followUpTime?: string;
  followUpNotes?: string;
  meetingScheduledDate?: string;
  meetingScheduledTime?: string;
  meetingType?: CrmMeetingType;
  meetingLocationOrLink?: string;
  meetingNotes?: string;
}

export interface CrmFollowUpPayload {
  date?: string;
  actionType?: 'Follow-up' | 'Meeting' | 'Call' | 'Note' | 'Status Change';
  meetingType?: CrmMeetingType;
  notes: string;
  outcome?: string;
  nextFollowUpDate?: string;
  nextFollowUpTime?: string;
  meetingScheduledDate?: string;
  meetingScheduledTime?: string;
  status?: CrmLeadStatus;
}

export interface CrmQueryParams {
  storeId?: string;
  storeNo?: string;
  search?: string;
  status?: string;
  leadType?: string;
  meetingType?: string;
  priority?: string;
  followUpFilter?: '' | 'today' | 'overdue' | 'upcoming';
  meetingFilter?: '' | 'today' | 'upcoming';
}

export const crmService = {
  // Sales Manager Portal endpoints (scoped to their own Sale No / Store No)
  getMyStoreLeads: async (
    params: CrmQueryParams = {}
  ): Promise<{
    store: { _id: string; storeNo: string; storeName: string; managerName: string };
    leads: CrmLead[];
    stats: CrmStats;
  }> => {
    const res = await api.get('/sales-portal/crm/leads', { params });
    return res.data.data;
  },

  createMyStoreLead: async (payload: CrmLeadPayload, storeIdQuery?: string): Promise<CrmLead> => {
    const res = await api.post('/sales-portal/crm/leads', payload, {
      params: storeIdQuery ? { storeId: storeIdQuery } : undefined,
    });
    return res.data.data;
  },

  updateMyStoreLead: async (
    id: string,
    payload: Partial<CrmLeadPayload>,
    storeIdQuery?: string
  ): Promise<CrmLead> => {
    const res = await api.put(`/sales-portal/crm/leads/${id}`, payload, {
      params: storeIdQuery ? { storeId: storeIdQuery } : undefined,
    });
    return res.data.data;
  },

  addMyStoreFollowUp: async (
    id: string,
    payload: CrmFollowUpPayload,
    storeIdQuery?: string
  ): Promise<CrmLead> => {
    const res = await api.post(`/sales-portal/crm/leads/${id}/follow-up`, payload, {
      params: storeIdQuery ? { storeId: storeIdQuery } : undefined,
    });
    return res.data.data;
  },

  deleteMyStoreLead: async (id: string, storeIdQuery?: string): Promise<void> => {
    await api.delete(`/sales-portal/crm/leads/${id}`, {
      params: storeIdQuery ? { storeId: storeIdQuery } : undefined,
    });
  },

  // Admin-Only endpoints (All Sale No / Store No * wise CRM)
  getAdminAllLeads: async (
    params: CrmQueryParams = {}
  ): Promise<{
    leads: CrmLead[];
    globalStats: CrmStats;
    storeSummaries: CrmStoreSummary[];
  }> => {
    const res = await api.get('/admin/crm/leads', { params });
    return res.data.data;
  },

  createAdminLead: async (payload: CrmLeadPayload): Promise<CrmLead> => {
    const res = await api.post('/admin/crm/leads', payload);
    return res.data.data;
  },

  updateAdminLead: async (id: string, payload: Partial<CrmLeadPayload>): Promise<CrmLead> => {
    const res = await api.put(`/admin/crm/leads/${id}`, payload);
    return res.data.data;
  },

  addAdminFollowUp: async (id: string, payload: CrmFollowUpPayload): Promise<CrmLead> => {
    const res = await api.post(`/admin/crm/leads/${id}/follow-up`, payload);
    return res.data.data;
  },

  deleteAdminLead: async (id: string): Promise<void> => {
    await api.delete(`/admin/crm/leads/${id}`);
  },
};
