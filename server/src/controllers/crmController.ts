import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/auth';
import { SalesStoreModel, ISalesStore } from '../models/SalesStore';
import { CrmLeadModel } from '../models/CrmLead';
import { ApiError } from '../utils/apiError';

interface CrmStatInput {
  status?: string;
  estimatedValue?: number;
  followUpDate?: string;
  meetingScheduledDate?: string;
}

const getTodayISODate = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const generateLeadCode = async (storeNo: string): Promise<string> => {
  const cleanStoreNo = storeNo.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 8) || 'STR';
  const count = await CrmLeadModel.countDocuments();
  let candidate = `CRM-${cleanStoreNo}-${1001 + count}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const exists = await CrmLeadModel.findOne({ leadCode: candidate }).lean();
    if (!exists) return candidate;
    candidate = `CRM-${cleanStoreNo}-${Math.floor(10000 + Math.random() * 90000)}`;
  }
  return `CRM-${cleanStoreNo}-${Date.now().toString().slice(-6)}`;
};

/**
 * Resolve the SalesStore document for a Sales Manager (or Admin inspecting a storeId).
 */
const resolveAssignedStore = async (req: AuthRequest): Promise<ISalesStore | null> => {
  const user = req.user;
  if (!user) return null;

  if (
    user.role === 'admin' &&
    req.query.storeId &&
    mongoose.Types.ObjectId.isValid(String(req.query.storeId))
  ) {
    return SalesStoreModel.findById(req.query.storeId).lean<ISalesStore>();
  }
  if (user.assignedStoreId) {
    return SalesStoreModel.findById(user.assignedStoreId).lean<ISalesStore>();
  }
  return SalesStoreModel.findOne({ managerUserId: user._id }).lean<ISalesStore>();
};

/**
 * Compute summary KPIs from a list of leads.
 */
const computeCrmStats = (leads: CrmStatInput[]) => {
  const today = getTodayISODate();
  let activeLeads = 0;
  let convertedLeads = 0;
  let lostLeads = 0;
  let todayFollowUps = 0;
  let overdueFollowUps = 0;
  let upcomingFollowUps = 0;
  let upcomingMeetings = 0;
  let todayMeetings = 0;
  let totalPipelineValue = 0;
  let convertedValue = 0;

  for (const lead of leads) {
    const status = lead.status || 'New';
    const val = Number(lead.estimatedValue || 0);
    const isClosed = status === 'Converted' || status === 'Lost';

    if (status === 'Converted') {
      convertedLeads += 1;
      convertedValue += val;
    } else if (status === 'Lost') {
      lostLeads += 1;
    } else {
      activeLeads += 1;
      totalPipelineValue += val;
    }

    if (!isClosed && lead.followUpDate) {
      if (lead.followUpDate === today) todayFollowUps += 1;
      else if (lead.followUpDate < today) overdueFollowUps += 1;
      else if (lead.followUpDate > today) upcomingFollowUps += 1;
    }

    if (!isClosed && lead.meetingScheduledDate) {
      if (lead.meetingScheduledDate === today) todayMeetings += 1;
      if (lead.meetingScheduledDate >= today) upcomingMeetings += 1;
    }
  }

  return {
    totalLeads: leads.length,
    activeLeads,
    convertedLeads,
    lostLeads,
    todayFollowUps,
    overdueFollowUps,
    upcomingFollowUps,
    todayMeetings,
    upcomingMeetings,
    totalPipelineValue: Math.round(totalPipelineValue * 100) / 100,
    convertedValue: Math.round(convertedValue * 100) / 100,
  };
};

/**
 * Build MongoDB filter object from query parameters.
 */
const buildLeadFilter = (query: Request['query'], baseFilter: Record<string, any> = {}) => {
  const filter: Record<string, any> = { ...baseFilter };
  const today = getTodayISODate();

  if (query.status && query.status !== 'All') {
    filter.status = String(query.status);
  }
  if (query.leadType && query.leadType !== 'All') {
    filter.leadType = String(query.leadType);
  }
  if (query.meetingType && query.meetingType !== 'All') {
    filter.meetingType = String(query.meetingType);
  }
  if (query.priority && query.priority !== 'All') {
    filter.priority = String(query.priority);
  }

  const excludeClosed = () => {
    if (!filter.status) {
      filter.status = { $nin: ['Converted', 'Lost'] };
    } else {
      filter.$and = [...(filter.$and || []), { status: { $nin: ['Converted', 'Lost'] } }];
    }
  };

  if (query.followUpFilter === 'today') {
    filter.followUpDate = today;
    excludeClosed();
  } else if (query.followUpFilter === 'overdue') {
    filter.followUpDate = { $ne: '', $lt: today };
    excludeClosed();
  } else if (query.followUpFilter === 'upcoming') {
    filter.followUpDate = { $gte: today };
    excludeClosed();
  }

  if (query.meetingFilter === 'today') {
    filter.meetingScheduledDate = today;
    excludeClosed();
  } else if (query.meetingFilter === 'upcoming') {
    filter.meetingScheduledDate = { $gte: today };
    excludeClosed();
  }

  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { leadCode: regex },
      { leadName: regex },
      { companyOrSalonName: regex },
      { phone: regex },
      { email: regex },
      { city: regex },
      { storeNo: regex },
      { storeName: regex },
      { interestedProducts: regex },
      { leadDetails: regex },
    ];
  }

  return filter;
};

const extractLeadFields = (body: Record<string, any>) => {
  const payload: Record<string, any> = {};
  const stringFields = [
    'leadName',
    'companyOrSalonName',
    'phone',
    'email',
    'city',
    'address',
    'leadSource',
    'leadType',
    'interestedProducts',
    'priority',
    'status',
    'leadDetails',
    'followUpDate',
    'followUpTime',
    'followUpNotes',
    'meetingScheduledDate',
    'meetingScheduledTime',
    'meetingType',
    'meetingLocationOrLink',
    'meetingNotes',
  ];

  for (const field of stringFields) {
    if (body[field] !== undefined) {
      payload[field] = String(body[field]).trim();
    }
  }
  if (payload.email) {
    payload.email = payload.email.toLowerCase();
  }
  if (body.estimatedValue !== undefined) {
    payload.estimatedValue = Math.max(0, Number(body.estimatedValue) || 0);
  }
  return payload;
};

/* ============================================================================
 * SALES MANAGER PORTAL ENDPOINTS (Per-Store / Sales ID Scoped)
 * ============================================================================ */

/**
 * GET /api/sales-portal/crm/leads
 * Sales Manager (or Admin with ?storeId=): List CRM leads & stats for their own Sale No / Store No
 */
export const getMyStoreCrmLeads = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const store = await resolveAssignedStore(req);
    if (!store) {
      return next(new ApiError('No Sales / Store assigned to this account', 404));
    }

    const [allStoreLeads, filteredLeads] = await Promise.all([
      CrmLeadModel.find({ storeId: store._id }).lean(),
      CrmLeadModel.find(buildLeadFilter(req.query, { storeId: store._id }))
        .sort({ updatedAt: -1, createdAt: -1 })
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        store: {
          _id: store._id,
          storeNo: store.storeNo,
          storeName: store.storeName,
          managerName: store.managerName,
        },
        leads: filteredLeads,
        stats: computeCrmStats(allStoreLeads),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/sales-portal/crm/leads
 * Sales Manager: Create a new CRM lead strictly under their assigned Sale No / Store No
 */
export const createMyStoreCrmLead = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) return next(new ApiError('Unauthorized', 401));

    const store = await resolveAssignedStore(req);
    if (!store) {
      return next(new ApiError('No Sales / Store assigned to this account', 404));
    }

    const fields = extractLeadFields(req.body);
    if (!fields.leadName) {
      return next(new ApiError('Lead / Contact name is required', 400));
    }
    if (!fields.phone) {
      return next(new ApiError('Phone number is required', 400));
    }

    const leadCode = await generateLeadCode(store.storeNo);
    const initialHistory = [];
    if (fields.followUpNotes || fields.followUpDate || fields.meetingScheduledDate) {
      initialHistory.push({
        date: fields.followUpDate || fields.meetingScheduledDate || getTodayISODate(),
        actionType: fields.meetingScheduledDate ? 'Meeting' : 'Follow-up',
        meetingType: fields.meetingType || 'None',
        notes:
          fields.followUpNotes ||
          fields.meetingNotes ||
          fields.leadDetails ||
          'Initial lead created',
        outcome: fields.status || 'New',
        nextFollowUpDate: fields.followUpDate || '',
        loggedBy: user._id,
        loggedByName: user.name || store.managerName,
      });
    }

    const lead = await CrmLeadModel.create({
      ...fields,
      leadCode,
      storeId: store._id,
      storeNo: store.storeNo,
      storeName: store.storeName,
      managerUserId: store.managerUserId,
      managerName: store.managerName,
      followUpHistory: initialHistory,
    });

    res.status(201).json({
      success: true,
      message: `Lead ${lead.leadCode} added to ${store.storeNo}`,
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/sales-portal/crm/leads/:id
 * Sales Manager: Update a CRM lead belonging to their store
 */
export const updateMyStoreCrmLead = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid lead ID', 400));
    }

    const store = await resolveAssignedStore(req);
    if (!store) {
      return next(new ApiError('No Sales / Store assigned to this account', 404));
    }

    const existing = await CrmLeadModel.findById(id);
    if (!existing) {
      return next(new ApiError('CRM Lead not found', 404));
    }
    if (String(existing.storeId) !== String(store._id)) {
      return next(new ApiError('Access denied: Lead belongs to another Sales / Store', 403));
    }

    const fields = extractLeadFields(req.body);
    if (fields.leadName !== undefined && !fields.leadName) {
      return next(new ApiError('Lead / Contact name cannot be empty', 400));
    }
    if (fields.phone !== undefined && !fields.phone) {
      return next(new ApiError('Phone number cannot be empty', 400));
    }

    Object.assign(existing, fields);
    await existing.save();

    res.status(200).json({
      success: true,
      message: `Lead ${existing.leadCode} updated`,
      data: existing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/sales-portal/crm/leads/:id/follow-up
 * Sales Manager: Log a follow-up / meeting note and optionally update dates & status
 */
export const addMyStoreCrmFollowUp = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) return next(new ApiError('Unauthorized', 401));

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid lead ID', 400));
    }

    const store = await resolveAssignedStore(req);
    if (!store) {
      return next(new ApiError('No Sales / Store assigned to this account', 404));
    }

    const lead = await CrmLeadModel.findById(id);
    if (!lead) {
      return next(new ApiError('CRM Lead not found', 404));
    }
    if (String(lead.storeId) !== String(store._id)) {
      return next(new ApiError('Access denied: Lead belongs to another Sales / Store', 403));
    }

    const {
      date,
      actionType = 'Follow-up',
      meetingType,
      notes,
      outcome = '',
      nextFollowUpDate = '',
      nextFollowUpTime = '',
      meetingScheduledDate,
      meetingScheduledTime,
      status,
    } = req.body;

    if (!notes || !String(notes).trim()) {
      return next(new ApiError('Follow-up notes are required', 400));
    }

    lead.followUpHistory.unshift({
      date: date ? String(date).trim() : getTodayISODate(),
      actionType,
      meetingType: meetingType || lead.meetingType || 'None',
      notes: String(notes).trim(),
      outcome: String(outcome).trim(),
      nextFollowUpDate: String(nextFollowUpDate).trim(),
      loggedBy: user._id as mongoose.Types.ObjectId,
      loggedByName: user.name || store.managerName,
    });

    if (nextFollowUpDate !== undefined && String(nextFollowUpDate).trim()) {
      lead.followUpDate = String(nextFollowUpDate).trim();
    }
    if (nextFollowUpTime !== undefined) {
      lead.followUpTime = String(nextFollowUpTime).trim();
    }
    lead.followUpNotes = String(notes).trim();

    if (meetingScheduledDate !== undefined) {
      lead.meetingScheduledDate = String(meetingScheduledDate).trim();
    }
    if (meetingScheduledTime !== undefined) {
      lead.meetingScheduledTime = String(meetingScheduledTime).trim();
    }
    if (meetingType !== undefined) {
      lead.meetingType = meetingType;
    }
    if (status) {
      lead.status = status;
    }

    await lead.save();

    res.status(200).json({
      success: true,
      message: 'Follow-up logged successfully',
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/sales-portal/crm/leads/:id
 * Sales Manager: Delete a lead belonging to their store
 */
export const deleteMyStoreCrmLead = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid lead ID', 400));
    }

    const store = await resolveAssignedStore(req);
    if (!store) {
      return next(new ApiError('No Sales / Store assigned to this account', 404));
    }

    const lead = await CrmLeadModel.findById(id);
    if (!lead) {
      return next(new ApiError('CRM Lead not found', 404));
    }
    if (String(lead.storeId) !== String(store._id)) {
      return next(new ApiError('Access denied: Lead belongs to another Sales / Store', 403));
    }

    await lead.deleteOne();
    res.status(200).json({ success: true, message: 'CRM Lead deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/* ============================================================================
 * ADMIN-ONLY ENDPOINTS (All Sale No / Store No * Wise CRM View)
 * ============================================================================ */

/**
 * GET /api/admin/crm/leads
 * Admin only: View all CRM leads across all Sale No / Store No * with per-store breakdown
 */
export const getAdminAllCrmLeads = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const baseFilter: Record<string, any> = {};
    if (req.query.storeId && req.query.storeId !== 'ALL') {
      if (!mongoose.Types.ObjectId.isValid(String(req.query.storeId))) {
        return next(new ApiError('Invalid storeId filter', 400));
      }
      baseFilter.storeId = new mongoose.Types.ObjectId(String(req.query.storeId));
    }
    if (req.query.storeNo && req.query.storeNo !== 'ALL') {
      baseFilter.storeNo = String(req.query.storeNo).trim().toUpperCase();
    }

    const [stores, allLeads, filteredLeads] = await Promise.all([
      SalesStoreModel.find().sort({ storeNo: 1 }).lean(),
      CrmLeadModel.find().lean(),
      CrmLeadModel.find(buildLeadFilter(req.query, baseFilter))
        .sort({ updatedAt: -1, createdAt: -1 })
        .lean(),
    ]);

    // Group stats per Sale No / Store No
    const leadsByStore = new Map<string, CrmStatInput[]>();
    for (const lead of allLeads) {
      const key = String(lead.storeId);
      const arr = leadsByStore.get(key) || [];
      arr.push(lead);
      leadsByStore.set(key, arr);
    }

    const storeSummaries = stores.map((st) => {
      const stLeads = leadsByStore.get(String(st._id)) || [];
      return {
        storeId: st._id,
        storeNo: st.storeNo,
        storeName: st.storeName,
        location: st.location,
        managerName: st.managerName,
        managerEmail: st.managerEmail,
        isActive: st.isActive,
        stats: computeCrmStats(stLeads),
      };
    });

    res.status(200).json({
      success: true,
      data: {
        leads: filteredLeads,
        globalStats: computeCrmStats(allLeads),
        storeSummaries,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/crm/leads
 * Admin only: Create a CRM lead for any chosen Sale No / Store No *
 */
export const createAdminCrmLead = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) return next(new ApiError('Unauthorized', 401));

    const { storeId } = req.body;
    if (!storeId || !mongoose.Types.ObjectId.isValid(String(storeId))) {
      return next(new ApiError('Valid Sale No / Store No is required', 400));
    }

    const store = await SalesStoreModel.findById(storeId).lean();
    if (!store) {
      return next(new ApiError('Selected Sales / Store not found', 404));
    }

    const fields = extractLeadFields(req.body);
    if (!fields.leadName) {
      return next(new ApiError('Lead / Contact name is required', 400));
    }
    if (!fields.phone) {
      return next(new ApiError('Phone number is required', 400));
    }

    const leadCode = await generateLeadCode(store.storeNo);
    const initialHistory = [];
    if (fields.followUpNotes || fields.followUpDate || fields.meetingScheduledDate) {
      initialHistory.push({
        date: fields.followUpDate || fields.meetingScheduledDate || getTodayISODate(),
        actionType: fields.meetingScheduledDate ? 'Meeting' : 'Follow-up',
        meetingType: fields.meetingType || 'None',
        notes:
          fields.followUpNotes ||
          fields.meetingNotes ||
          fields.leadDetails ||
          'Initial lead created by Admin',
        outcome: fields.status || 'New',
        nextFollowUpDate: fields.followUpDate || '',
        loggedBy: user._id,
        loggedByName: user.name || 'Admin',
      });
    }

    const lead = await CrmLeadModel.create({
      ...fields,
      leadCode,
      storeId: store._id,
      storeNo: store.storeNo,
      storeName: store.storeName,
      managerUserId: store.managerUserId,
      managerName: store.managerName,
      followUpHistory: initialHistory,
    });

    res.status(201).json({
      success: true,
      message: `Lead ${lead.leadCode} assigned to ${store.storeNo}`,
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/crm/leads/:id
 * Admin only: Update any CRM lead (and optionally reassign Sale No / Store No)
 */
export const updateAdminCrmLead = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid lead ID', 400));
    }

    const existing = await CrmLeadModel.findById(id);
    if (!existing) {
      return next(new ApiError('CRM Lead not found', 404));
    }

    if (req.body.storeId && String(req.body.storeId) !== String(existing.storeId)) {
      if (!mongoose.Types.ObjectId.isValid(String(req.body.storeId))) {
        return next(new ApiError('Invalid storeId', 400));
      }
      const newStore = await SalesStoreModel.findById(req.body.storeId).lean();
      if (!newStore) {
        return next(new ApiError('Target Sales / Store not found', 404));
      }
      existing.storeId = newStore._id as mongoose.Types.ObjectId;
      existing.storeNo = newStore.storeNo;
      existing.storeName = newStore.storeName;
      existing.managerUserId = newStore.managerUserId;
      existing.managerName = newStore.managerName;
    }

    const fields = extractLeadFields(req.body);
    if (fields.leadName !== undefined && !fields.leadName) {
      return next(new ApiError('Lead / Contact name cannot be empty', 400));
    }
    if (fields.phone !== undefined && !fields.phone) {
      return next(new ApiError('Phone number cannot be empty', 400));
    }
    Object.assign(existing, fields);
    await existing.save();

    res.status(200).json({
      success: true,
      message: `Lead ${existing.leadCode} updated`,
      data: existing,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/crm/leads/:id/follow-up
 * Admin only: Log a follow-up on any CRM lead
 */
export const addAdminCrmFollowUp = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) return next(new ApiError('Unauthorized', 401));

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid lead ID', 400));
    }

    const lead = await CrmLeadModel.findById(id);
    if (!lead) {
      return next(new ApiError('CRM Lead not found', 404));
    }

    const {
      date,
      actionType = 'Follow-up',
      meetingType,
      notes,
      outcome = '',
      nextFollowUpDate = '',
      nextFollowUpTime = '',
      meetingScheduledDate,
      meetingScheduledTime,
      status,
    } = req.body;

    if (!notes || !String(notes).trim()) {
      return next(new ApiError('Follow-up notes are required', 400));
    }

    lead.followUpHistory.unshift({
      date: date ? String(date).trim() : getTodayISODate(),
      actionType,
      meetingType: meetingType || lead.meetingType || 'None',
      notes: String(notes).trim(),
      outcome: String(outcome).trim(),
      nextFollowUpDate: String(nextFollowUpDate).trim(),
      loggedBy: user._id as mongoose.Types.ObjectId,
      loggedByName: user.name || 'Admin',
    });

    if (nextFollowUpDate !== undefined && String(nextFollowUpDate).trim()) {
      lead.followUpDate = String(nextFollowUpDate).trim();
    }
    if (nextFollowUpTime !== undefined) {
      lead.followUpTime = String(nextFollowUpTime).trim();
    }
    lead.followUpNotes = String(notes).trim();

    if (meetingScheduledDate !== undefined) {
      lead.meetingScheduledDate = String(meetingScheduledDate).trim();
    }
    if (meetingScheduledTime !== undefined) {
      lead.meetingScheduledTime = String(meetingScheduledTime).trim();
    }
    if (meetingType !== undefined) {
      lead.meetingType = meetingType;
    }
    if (status) {
      lead.status = status;
    }

    await lead.save();

    res.status(200).json({
      success: true,
      message: 'Follow-up logged successfully',
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/admin/crm/leads/:id
 * Admin only: Delete any CRM lead
 */
export const deleteAdminCrmLead = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid lead ID', 400));
    }
    const lead = await CrmLeadModel.findByIdAndDelete(id);
    if (!lead) {
      return next(new ApiError('CRM Lead not found', 404));
    }
    res.status(200).json({ success: true, message: 'CRM Lead deleted successfully' });
  } catch (error) {
    next(error);
  }
};
