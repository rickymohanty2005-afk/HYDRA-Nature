import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Search,
  Calendar,
  Clock,
  Phone,
  Mail,
  MapPin,
  Building2,
  Video,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Edit3,
  Trash2,
  X,
  RefreshCw,
  MessageSquarePlus,
  Store,
  IndianRupee,
  FileText,
  Sparkles,
  Filter,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  crmService,
  CrmLead,
  CrmLeadPayload,
  CrmLeadSource,
  CrmLeadStatus,
  CrmLeadType,
  CrmMeetingType,
  CrmPriority,
  CrmStats,
  CrmStoreSummary,
} from '../../services/crmService';
import { getTodayISO } from '../../utils/stockSync';
import { HydraHaloLoader } from '../common/HydraHaloLoader';

const LEAD_STATUSES: CrmLeadStatus[] = [
  'New',
  'Contacted',
  'Follow-up Scheduled',
  'Meeting Scheduled',
  'Proposal Sent',
  'Negotiation',
  'Converted',
  'Lost',
];

const LEAD_TYPES: CrmLeadType[] = [
  'Retail Customer',
  'Salon / Spa',
  'Clinic / Dermatologist',
  'Distributor / Wholesale',
  'Corporate Gifting',
  'VIP Client',
  'Other',
];

const MEETING_TYPES: CrmMeetingType[] = [
  'None',
  'In-Person',
  'Store Visit',
  'Phone Call',
  'Video Call',
  'Product Demo',
];

const LEAD_SOURCES: CrmLeadSource[] = [
  'Walk-in',
  'Phone Inquiry',
  'Instagram / Social',
  'Website',
  'Referral',
  'Field Visit',
  'Event / Expo',
  'Other',
];

const PRIORITIES: CrmPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

const STATUS_BADGE: Record<CrmLeadStatus, string> = {
  New: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-900/25 dark:text-sky-300 dark:border-sky-800',
  Contacted: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/25 dark:text-indigo-300 dark:border-indigo-800',
  'Follow-up Scheduled': 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/25 dark:text-amber-300 dark:border-amber-800',
  'Meeting Scheduled': 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/25 dark:text-purple-300 dark:border-purple-800',
  'Proposal Sent': 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/25 dark:text-cyan-300 dark:border-cyan-800',
  Negotiation: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/25 dark:text-orange-300 dark:border-orange-800',
  Converted: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:border-emerald-800',
  Lost: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/25 dark:text-red-300 dark:border-red-800',
};

const PRIORITY_BADGE: Record<CrmPriority, string> = {
  Low: 'bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-zinc-300',
  Medium: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  High: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  Urgent: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

const EMPTY_STATS: CrmStats = {
  totalLeads: 0,
  activeLeads: 0,
  convertedLeads: 0,
  lostLeads: 0,
  todayFollowUps: 0,
  overdueFollowUps: 0,
  upcomingFollowUps: 0,
  todayMeetings: 0,
  upcomingMeetings: 0,
  totalPipelineValue: 0,
  convertedValue: 0,
};

const EMPTY_FORM: CrmLeadPayload = {
  storeId: '',
  leadName: '',
  companyOrSalonName: '',
  phone: '',
  email: '',
  city: '',
  address: '',
  leadSource: 'Walk-in',
  leadType: 'Retail Customer',
  interestedProducts: '',
  estimatedValue: 0,
  priority: 'Medium',
  status: 'New',
  leadDetails: '',
  followUpDate: '',
  followUpTime: '',
  followUpNotes: '',
  meetingScheduledDate: '',
  meetingScheduledTime: '',
  meetingType: 'None',
  meetingLocationOrLink: '',
  meetingNotes: '',
};

interface CrmWorkspaceProps {
  mode: 'sales_manager' | 'admin';
  storeIdQuery?: string;
}

export const CrmWorkspace: React.FC<CrmWorkspaceProps> = ({ mode, storeIdQuery }) => {
  const today = getTodayISO();
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [stats, setStats] = useState<CrmStats>(EMPTY_STATS);
  const [storeInfo, setStoreInfo] = useState<{
    _id: string;
    storeNo: string;
    storeName: string;
    managerName: string;
  } | null>(null);
  const [storeSummaries, setStoreSummaries] = useState<CrmStoreSummary[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('ALL');

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [leadTypeFilter, setLeadTypeFilter] = useState('All');
  const [meetingTypeFilter, setMeetingTypeFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [quickView, setQuickView] = useState<
    'all' | 'today_followup' | 'overdue_followup' | 'upcoming_meetings' | 'converted'
  >('all');

  // Add/Edit Lead Modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<CrmLead | null>(null);
  const [form, setForm] = useState<CrmLeadPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Detail & Follow-up Drawer/Modal
  const [detailLead, setDetailLead] = useState<CrmLead | null>(null);
  const [fuDate, setFuDate] = useState(today);
  const [fuActionType, setFuActionType] = useState<'Follow-up' | 'Meeting' | 'Call' | 'Note' | 'Status Change'>('Follow-up');
  const [fuMeetingType, setFuMeetingType] = useState<CrmMeetingType>('None');
  const [fuNotes, setFuNotes] = useState('');
  const [fuOutcome, setFuOutcome] = useState('');
  const [fuNextDate, setFuNextDate] = useState('');
  const [fuNextTime, setFuNextTime] = useState('');
  const [fuMeetingDate, setFuMeetingDate] = useState('');
  const [fuMeetingTime, setFuMeetingTime] = useState('');
  const [fuStatus, setFuStatus] = useState<CrmLeadStatus>('Follow-up Scheduled');
  const [loggingFollowUp, setLoggingFollowUp] = useState(false);

  const fetchCrmData = async () => {
    try {
      setLoading(true);
      if (mode === 'admin') {
        const res = await crmService.getAdminAllLeads({
          storeId: selectedStoreId !== 'ALL' ? selectedStoreId : undefined,
        });
        setLeads(res.leads || []);
        setStats(res.globalStats || EMPTY_STATS);
        setStoreSummaries(res.storeSummaries || []);
      } else {
        const res = await crmService.getMyStoreLeads(
          storeIdQuery ? { storeId: storeIdQuery } : {}
        );
        setStoreInfo(res.store);
        setLeads(res.leads || []);
        setStats(res.stats || EMPTY_STATS);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load CRM data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCrmData();
  }, [mode, storeIdQuery, selectedStoreId]);

  const displayedStats = useMemo(() => {
    if (mode === 'admin' && selectedStoreId !== 'ALL') {
      const found = storeSummaries.find((s) => s.storeId === selectedStoreId);
      if (found) return found.stats;
    }
    return stats;
  }, [mode, selectedStoreId, storeSummaries, stats]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      const isClosed = lead.status === 'Converted' || lead.status === 'Lost';
      if (quickView === 'today_followup' && (isClosed || lead.followUpDate !== today)) return false;
      if (
        quickView === 'overdue_followup' &&
        (isClosed || !lead.followUpDate || lead.followUpDate >= today)
      ) {
        return false;
      }
      if (
        quickView === 'upcoming_meetings' &&
        (isClosed || !lead.meetingScheduledDate || lead.meetingScheduledDate < today)
      ) {
        return false;
      }
      if (quickView === 'converted' && lead.status !== 'Converted') return false;

      if (statusFilter !== 'All' && lead.status !== statusFilter) return false;
      if (leadTypeFilter !== 'All' && lead.leadType !== leadTypeFilter) return false;
      if (meetingTypeFilter !== 'All' && lead.meetingType !== meetingTypeFilter) return false;
      if (priorityFilter !== 'All' && lead.priority !== priorityFilter) return false;

      if (q) {
        const hay = `${lead.leadCode} ${lead.leadName} ${lead.companyOrSalonName} ${lead.phone} ${lead.email} ${lead.city} ${lead.storeNo} ${lead.storeName} ${lead.interestedProducts} ${lead.leadDetails}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, quickView, statusFilter, leadTypeFilter, meetingTypeFilter, priorityFilter, search, today]);

  const openAddModal = () => {
    setEditingLead(null);
    setForm({
      ...EMPTY_FORM,
      storeId:
        mode === 'admin'
          ? selectedStoreId !== 'ALL'
            ? selectedStoreId
            : storeSummaries[0]?.storeId || ''
          : storeInfo?._id || '',
      followUpDate: today,
    });
    setFormModalOpen(true);
  };

  const openEditModal = (lead: CrmLead) => {
    setEditingLead(lead);
    setForm({
      storeId: lead.storeId,
      leadName: lead.leadName,
      companyOrSalonName: lead.companyOrSalonName || '',
      phone: lead.phone,
      email: lead.email || '',
      city: lead.city || '',
      address: lead.address || '',
      leadSource: lead.leadSource,
      leadType: lead.leadType,
      interestedProducts: lead.interestedProducts || '',
      estimatedValue: lead.estimatedValue || 0,
      priority: lead.priority,
      status: lead.status,
      leadDetails: lead.leadDetails || '',
      followUpDate: lead.followUpDate || '',
      followUpTime: lead.followUpTime || '',
      followUpNotes: lead.followUpNotes || '',
      meetingScheduledDate: lead.meetingScheduledDate || '',
      meetingScheduledTime: lead.meetingScheduledTime || '',
      meetingType: lead.meetingType || 'None',
      meetingLocationOrLink: lead.meetingLocationOrLink || '',
      meetingNotes: lead.meetingNotes || '',
    });
    setFormModalOpen(true);
  };

  const openDetailModal = (lead: CrmLead) => {
    setDetailLead(lead);
    setFuDate(today);
    setFuActionType('Follow-up');
    setFuMeetingType(lead.meetingType || 'None');
    setFuNotes('');
    setFuOutcome('');
    setFuNextDate(lead.followUpDate || '');
    setFuNextTime(lead.followUpTime || '');
    setFuMeetingDate(lead.meetingScheduledDate || '');
    setFuMeetingTime(lead.meetingScheduledTime || '');
    setFuStatus(lead.status);
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.leadName.trim() || !form.phone.trim()) {
      toast.error('Lead Name and Phone Number are required');
      return;
    }
    if (mode === 'admin' && !form.storeId) {
      toast.error('Please select a Sale No / Store No *');
      return;
    }

    try {
      setSaving(true);
      if (editingLead) {
        const updated =
          mode === 'admin'
            ? await crmService.updateAdminLead(editingLead._id, form)
            : await crmService.updateMyStoreLead(editingLead._id, form, storeIdQuery);
        toast.success(`Updated ${updated.leadCode}`);
        if (detailLead?._id === updated._id) setDetailLead(updated);
      } else {
        const created =
          mode === 'admin'
            ? await crmService.createAdminLead(form)
            : await crmService.createMyStoreLead(form, storeIdQuery);
        toast.success(`Added lead ${created.leadCode}`);
      }
      setFormModalOpen(false);
      await fetchCrmData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save lead');
    } finally {
      setSaving(false);
    }
  };

  const handleLogFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailLead) return;
    if (!fuNotes.trim()) {
      toast.error('Please enter follow-up / meeting notes');
      return;
    }

    try {
      setLoggingFollowUp(true);
      const payload = {
        date: fuDate,
        actionType: fuActionType,
        meetingType: fuMeetingType,
        notes: fuNotes.trim(),
        outcome: fuOutcome.trim(),
        nextFollowUpDate: fuNextDate,
        nextFollowUpTime: fuNextTime,
        meetingScheduledDate: fuMeetingDate,
        meetingScheduledTime: fuMeetingTime,
        status: fuStatus,
      };
      const updated =
        mode === 'admin'
          ? await crmService.addAdminFollowUp(detailLead._id, payload)
          : await crmService.addMyStoreFollowUp(detailLead._id, payload, storeIdQuery);
      toast.success('Follow-up logged');
      setDetailLead(updated);
      setFuNotes('');
      setFuOutcome('');
      await fetchCrmData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to log follow-up');
    } finally {
      setLoggingFollowUp(false);
    }
  };

  const handleDeleteLead = async (lead: CrmLead) => {
    if (!window.confirm(`Delete lead ${lead.leadCode} (${lead.leadName})?`)) return;
    try {
      if (mode === 'admin') {
        await crmService.deleteAdminLead(lead._id);
      } else {
        await crmService.deleteMyStoreLead(lead._id, storeIdQuery);
      }
      toast.success(`Deleted ${lead.leadCode}`);
      if (detailLead?._id === lead._id) setDetailLead(null);
      await fetchCrmData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete lead');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E3EAEA] bg-white p-5 dark:border-[#26262e] dark:bg-[#121215] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0b0b0b] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white dark:bg-[#26262e]">
              <Sparkles className="h-3 w-3 text-[#85CED1]" />
              {mode === 'admin' ? 'Admin CRM Control' : 'Sales Manager CRM'}
            </span>
            {mode === 'sales_manager' && storeInfo && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#85CED1]/60 bg-[#85CED1]/15 px-3 py-1 text-[11px] font-semibold text-[#0C241B] dark:text-[#85CED1]">
                <Store className="h-3 w-3" />
                {storeInfo.storeNo} • {storeInfo.storeName}
              </span>
            )}
          </div>
          <h2 className="mt-2 font-serif text-xl font-normal text-[#0b0b0b] dark:text-[#f4f4f6] sm:text-2xl">
            {mode === 'admin'
              ? 'Customer Relationship Management (Sale No / Store No Wise)'
              : 'Leads, Follow-ups & Meeting Scheduler'}
          </h2>
          <p className="mt-0.5 text-xs text-[#6b6b6b] dark:text-[#9a9aa6]">
            {mode === 'admin'
              ? 'Monitor and manage leads, follow-ups, scheduled meetings, types, and details across every Sale No / Store No.'
              : 'Track your store leads, schedule follow-ups and meetings, log meeting types, and manage customer details.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchCrmData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3.5 py-2 text-xs font-medium text-[#0b0b0b] transition-colors hover:border-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b0b0b] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1f2937] dark:bg-[#85CED1] dark:text-[#0C241B] dark:hover:bg-[#6FBEC2]"
          >
            <Plus className="h-4 w-4" />
            Add New Lead
          </button>
        </div>
      </div>

      {/* Admin Only: Sale No / Store No * Wise Summary Selector */}
      {mode === 'admin' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6b6b6b] dark:text-[#9a9aa6]">
              Sale No / Store No * Wise CRM Breakdown
            </h3>
            {selectedStoreId !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedStoreId('ALL')}
                className="text-xs font-medium text-[#0b0b0b] underline dark:text-[#85CED1]"
              >
                Show All Stores
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setSelectedStoreId('ALL')}
              className={`rounded-2xl border p-4 text-left transition-all ${
                selectedStoreId === 'ALL'
                  ? 'border-[#0b0b0b] bg-[#0b0b0b] text-white shadow-sm dark:border-[#85CED1] dark:bg-[#1a2c2c]'
                  : 'border-[#E3EAEA] bg-white hover:border-[#85CED1] dark:border-[#26262e] dark:bg-[#121215]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                  All Sale No / Store No
                </span>
                <Users className="h-4 w-4 opacity-80" />
              </div>
              <p className="mt-2 text-2xl font-semibold">{stats.totalLeads} Leads</p>
              <p className="mt-1 text-[11px] opacity-80">
                {storeSummaries.length} Stores • {stats.todayFollowUps + stats.overdueFollowUps} Follow-ups due
              </p>
            </button>

            {storeSummaries.map((st) => {
              const active = selectedStoreId === st.storeId;
              return (
                <button
                  key={st.storeId}
                  type="button"
                  onClick={() => setSelectedStoreId(st.storeId)}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? 'border-[#0b0b0b] bg-[#0b0b0b] text-white shadow-sm dark:border-[#85CED1] dark:bg-[#1a2c2c]'
                      : 'border-[#E3EAEA] bg-white hover:border-[#85CED1] dark:border-[#26262e] dark:bg-[#121215]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate rounded-md bg-[#85CED1]/20 px-2 py-0.5 text-[11px] font-bold text-[#0C241B] dark:text-[#85CED1]">
                      {st.storeNo}
                    </span>
                    <span className="text-[11px] opacity-75">{st.stats.totalLeads} Leads</span>
                  </div>
                  <p className="mt-2 truncate text-sm font-semibold">{st.storeName}</p>
                  <p className="truncate text-[11px] opacity-75">Mgr: {st.managerName}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] opacity-85">
                    <span>Due: {st.stats.todayFollowUps + st.stats.overdueFollowUps}</span>
                    <span>Mtgs: {st.stats.upcomingMeetings}</span>
                    <span>Won: {st.stats.convertedLeads}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
          <div className="flex items-center justify-between text-xs text-[#6b6b6b] dark:text-[#9a9aa6]">
            <span>Total Leads</span>
            <Users className="h-4 w-4 text-[#85CED1]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
            {displayedStats.totalLeads}
          </p>
          <p className="mt-1 text-[11px] text-[#6b6b6b] dark:text-[#9a9aa6]">
            {displayedStats.activeLeads} active • {displayedStats.convertedLeads} converted
          </p>
        </div>

        <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
          <div className="flex items-center justify-between text-xs text-[#6b6b6b] dark:text-[#9a9aa6]">
            <span>Follow-ups Due</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
            {displayedStats.todayFollowUps + displayedStats.overdueFollowUps}
          </p>
          <p className="mt-1 text-[11px]">
            <span className="text-amber-600 dark:text-amber-400">
              {displayedStats.todayFollowUps} today
            </span>
            {' • '}
            <span className="text-red-600 dark:text-red-400">
              {displayedStats.overdueFollowUps} overdue
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
          <div className="flex items-center justify-between text-xs text-[#6b6b6b] dark:text-[#9a9aa6]">
            <span>Meetings Scheduled</span>
            <Calendar className="h-4 w-4 text-purple-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
            {displayedStats.upcomingMeetings}
          </p>
          <p className="mt-1 text-[11px] text-[#6b6b6b] dark:text-[#9a9aa6]">
            {displayedStats.todayMeetings} scheduled for today
          </p>
        </div>

        <div className="rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
          <div className="flex items-center justify-between text-xs text-[#6b6b6b] dark:text-[#9a9aa6]">
            <span>Pipeline Value</span>
            <IndianRupee className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
            ₹{displayedStats.totalPipelineValue.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400">
            Converted: ₹{displayedStats.convertedValue.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Quick Views + Filters */}
      <div className="space-y-3 rounded-2xl border border-[#E3EAEA] bg-white p-4 dark:border-[#26262e] dark:bg-[#121215]">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Leads' },
            { id: 'today_followup', label: `Today's Follow-ups (${displayedStats.todayFollowUps})` },
            { id: 'overdue_followup', label: `Overdue (${displayedStats.overdueFollowUps})` },
            { id: 'upcoming_meetings', label: `Upcoming Meetings (${displayedStats.upcomingMeetings})` },
            { id: 'converted', label: `Converted (${displayedStats.convertedLeads})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setQuickView(tab.id as any)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                quickView === tab.id
                  ? 'bg-[#0b0b0b] text-white dark:bg-[#85CED1] dark:text-[#0C241B]'
                  : 'bg-[#F4F7F7] text-[#3d4a4a] hover:bg-[#E3EAEA] dark:bg-[#1a1a20] dark:text-[#b4b4be]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa5a5]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lead name, phone, salon, city, store no, details..."
              className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] py-2 pl-9 pr-3 text-xs text-[#0b0b0b] focus:border-[#0b0b0b] focus:outline-none dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-xs text-[#0b0b0b] focus:outline-none dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
          >
            <option value="All">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={leadTypeFilter}
            onChange={(e) => setLeadTypeFilter(e.target.value)}
            aria-label="Filter by lead type"
            className="rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-xs text-[#0b0b0b] focus:outline-none dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
          >
            <option value="All">All Lead Types</option>
            {LEAD_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={meetingTypeFilter}
            onChange={(e) => setMeetingTypeFilter(e.target.value)}
            aria-label="Filter by meeting type"
            className="rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-xs text-[#0b0b0b] focus:outline-none dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
          >
            <option value="All">All Meeting Types</option>
            {MEETING_TYPES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Leads Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAEA] bg-white dark:border-[#26262e] dark:bg-[#121215]">
        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center">
            <HydraHaloLoader label="Loading CRM leads" />
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
            <Filter className="h-10 w-10 text-[#9aa5a5]" />
            <p className="mt-3 text-sm font-medium text-[#0b0b0b] dark:text-[#f4f4f6]">
              No CRM leads match your current filter
            </p>
            <p className="mt-1 text-xs text-[#6b6b6b] dark:text-[#9a9aa6]">
              Click "Add New Lead" to record a customer lead, follow-up, or scheduled meeting.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-xs">
              <thead className="border-b border-[#E3EAEA] bg-[#F4F7F7] text-[11px] uppercase tracking-wider text-[#6b6b6b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#9a9aa6]">
                <tr>
                  <th className="px-4 py-3">Lead & Contact</th>
                  {mode === 'admin' && <th className="px-4 py-3">Sale No / Store No *</th>}
                  <th className="px-4 py-3">Type & Source</th>
                  <th className="px-4 py-3">Follow-up</th>
                  <th className="px-4 py-3">Meeting Date & Type</th>
                  <th className="px-4 py-3">Lead Details & Value</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAEA] dark:divide-[#26262e]">
                {filteredLeads.map((lead) => {
                  const isClosed = lead.status === 'Converted' || lead.status === 'Lost';
                  const isOverdue = !isClosed && lead.followUpDate && lead.followUpDate < today;
                  const isTodayFu = !isClosed && lead.followUpDate === today;

                  return (
                    <tr
                      key={lead._id}
                      className="transition-colors hover:bg-[#F9FBFB] dark:hover:bg-[#18181d]"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-semibold text-[#6b6b6b] dark:text-[#9a9aa6]">
                            {lead.leadCode}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${PRIORITY_BADGE[lead.priority]}`}
                          >
                            {lead.priority}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => openDetailModal(lead)}
                          className="mt-1 text-left text-sm font-semibold text-[#0b0b0b] hover:underline dark:text-[#f4f4f6]"
                        >
                          {lead.leadName}
                        </button>
                        {lead.companyOrSalonName && (
                          <p className="flex items-center gap-1 text-[11px] text-[#3d4a4a] dark:text-[#b4b4be]">
                            <Building2 className="h-3 w-3" />
                            {lead.companyOrSalonName}
                          </p>
                        )}
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6b6b6b] dark:text-[#9a9aa6]">
                          <Phone className="h-3 w-3" />
                          {lead.phone}
                          {lead.city ? ` • ${lead.city}` : ''}
                        </p>
                      </td>

                      {mode === 'admin' && (
                        <td className="px-4 py-3.5 align-top">
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#85CED1]/20 px-2 py-0.5 text-[11px] font-bold text-[#0C241B] dark:text-[#85CED1]">
                            <Store className="h-3 w-3" />
                            {lead.storeNo}
                          </span>
                          <p className="mt-1 text-[11px] font-medium text-[#0b0b0b] dark:text-[#f4f4f6]">
                            {lead.storeName}
                          </p>
                          <p className="text-[11px] text-[#6b6b6b] dark:text-[#9a9aa6]">
                            Mgr: {lead.managerName}
                          </p>
                        </td>
                      )}

                      <td className="px-4 py-3.5 align-top">
                        <span className="inline-block rounded-lg border border-[#E3EAEA] bg-[#F4F7F7] px-2 py-0.5 text-[11px] font-medium text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]">
                          {lead.leadType}
                        </span>
                        <p className="mt-1 text-[11px] text-[#6b6b6b] dark:text-[#9a9aa6]">
                          Source: {lead.leadSource}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        {lead.followUpDate ? (
                          <div>
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                isOverdue
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                                  : isTodayFu
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                                  : 'bg-[#F4F7F7] text-[#0b0b0b] dark:bg-[#1a1a20] dark:text-[#f4f4f6]'
                              }`}
                            >
                              <Clock className="h-3 w-3" />
                              {lead.followUpDate}
                              {lead.followUpTime ? ` ${lead.followUpTime}` : ''}
                            </span>
                            {isOverdue && (
                              <p className="mt-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
                                Overdue
                              </p>
                            )}
                            {lead.followUpNotes && (
                              <p className="mt-1 line-clamp-2 max-w-[180px] text-[11px] text-[#6b6b6b] dark:text-[#9a9aa6]">
                                {lead.followUpNotes}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#9aa5a5]">Not scheduled</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        {lead.meetingScheduledDate ? (
                          <div>
                            <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                              <Calendar className="h-3 w-3" />
                              {lead.meetingScheduledDate}
                              {lead.meetingScheduledTime ? ` ${lead.meetingScheduledTime}` : ''}
                            </span>
                            <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#0b0b0b] dark:text-[#f4f4f6]">
                              <Video className="h-3 w-3 text-purple-500" />
                              {lead.meetingType}
                            </p>
                            {lead.meetingLocationOrLink && (
                              <p className="line-clamp-1 max-w-[160px] text-[10px] text-[#6b6b6b] dark:text-[#9a9aa6]">
                                {lead.meetingLocationOrLink}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#9aa5a5]">
                            {lead.meetingType !== 'None' ? lead.meetingType : 'No meeting'}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                          ₹{(lead.estimatedValue || 0).toLocaleString('en-IN')}
                        </p>
                        {lead.interestedProducts && (
                          <p className="mt-0.5 line-clamp-1 max-w-[180px] text-[11px] text-[#3d4a4a] dark:text-[#b4b4be]">
                            Products: {lead.interestedProducts}
                          </p>
                        )}
                        {lead.leadDetails && (
                          <p className="mt-0.5 line-clamp-2 max-w-[200px] text-[11px] text-[#6b6b6b] dark:text-[#9a9aa6]">
                            {lead.leadDetails}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE[lead.status]}`}
                        >
                          {lead.status}
                        </span>
                        <p className="mt-1 text-[10px] text-[#9aa5a5]">
                          {lead.followUpHistory?.length || 0} log(s)
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-right align-top">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDetailModal(lead)}
                            title="View Details & Log Follow-up"
                            className="rounded-lg border border-[#E3EAEA] p-1.5 text-[#0b0b0b] hover:bg-[#F4F7F7] dark:border-[#26262e] dark:text-[#f4f4f6] dark:hover:bg-[#1a1a20]"
                          >
                            <MessageSquarePlus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(lead)}
                            title="Edit Lead"
                            className="rounded-lg border border-[#E3EAEA] p-1.5 text-[#0b0b0b] hover:bg-[#F4F7F7] dark:border-[#26262e] dark:text-[#f4f4f6] dark:hover:bg-[#1a1a20]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLead(lead)}
                            title="Delete Lead"
                            className="rounded-lg border border-[#E3EAEA] p-1.5 text-red-600 hover:bg-red-50 dark:border-[#26262e] dark:hover:bg-red-900/20"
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

      {/* Add / Edit Lead Modal */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E3EAEA] bg-white p-6 shadow-2xl dark:border-[#26262e] dark:bg-[#121215]">
            <div className="flex items-center justify-between border-b border-[#E3EAEA] pb-4 dark:border-[#26262e]">
              <div>
                <h3 className="font-serif text-xl text-[#0b0b0b] dark:text-[#f4f4f6]">
                  {editingLead ? `Edit Lead (${editingLead.leadCode})` : 'Add New CRM Lead'}
                </h3>
                <p className="text-xs text-[#6b6b6b] dark:text-[#9a9aa6]">
                  Record lead details, follow-up schedule, meeting date, and type.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="rounded-lg p-1.5 text-[#6b6b6b] hover:bg-[#F4F7F7] dark:hover:bg-[#1a1a20]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLead} className="mt-5 space-y-5 text-xs">
              {mode === 'admin' && (
                <div>
                  <label className="mb-1 block font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                    Sale No / Store No *
                  </label>
                  <select
                    required
                    value={form.storeId || ''}
                    onChange={(e) => setForm({ ...form, storeId: e.target.value })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2.5 text-xs text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  >
                    <option value="">Select Sale No / Store No</option>
                    {storeSummaries.map((st) => (
                      <option key={st.storeId} value={st.storeId}>
                        {st.storeNo} — {st.storeName} (Mgr: {st.managerName})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Section 1: Contact Details */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Lead / Contact Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.leadName}
                    onChange={(e) => setForm({ ...form, leadName: e.target.value })}
                    placeholder="e.g., Priya Sharma"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Company / Salon / Clinic Name
                  </label>
                  <input
                    type="text"
                    value={form.companyOrSalonName || ''}
                    onChange={(e) => setForm({ ...form, companyOrSalonName: e.target.value })}
                    placeholder="e.g., Aura Luxury Salon"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email || ''}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="client@example.com"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    City
                  </label>
                  <input
                    type="text"
                    value={form.city || ''}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g., Mumbai"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Address
                  </label>
                  <input
                    type="text"
                    value={form.address || ''}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Street / Area"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
              </div>

              {/* Section 2: Lead Type, Status & Details */}
              <div className="grid grid-cols-1 gap-3 border-t border-[#E3EAEA] pt-4 dark:border-[#26262e] sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Lead Type
                  </label>
                  <select
                    value={form.leadType}
                    onChange={(e) => setForm({ ...form, leadType: e.target.value as CrmLeadType })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  >
                    {LEAD_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Lead Source
                  </label>
                  <select
                    value={form.leadSource}
                    onChange={(e) => setForm({ ...form, leadSource: e.target.value as CrmLeadSource })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  >
                    {LEAD_SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as CrmLeadStatus })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as CrmPriority })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Estimated Value (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.estimatedValue || 0}
                    onChange={(e) => setForm({ ...form, estimatedValue: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Interested Products
                  </label>
                  <input
                    type="text"
                    value={form.interestedProducts || ''}
                    onChange={(e) => setForm({ ...form, interestedProducts: e.target.value })}
                    placeholder="e.g., Hydra Serum, Cleanser"
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                  Lead Details / Requirements
                </label>
                <textarea
                  rows={2}
                  value={form.leadDetails || ''}
                  onChange={(e) => setForm({ ...form, leadDetails: e.target.value })}
                  placeholder="Detailed notes about customer requirements, skin/salon needs, order volume..."
                  className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                />
              </div>

              {/* Section 3: Follow-up & Meeting Scheduling */}
              <div className="grid grid-cols-1 gap-3 border-t border-[#E3EAEA] pt-4 dark:border-[#26262e] sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Follow-up Date
                  </label>
                  <input
                    type="date"
                    value={form.followUpDate || ''}
                    onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Follow-up Time
                  </label>
                  <input
                    type="time"
                    value={form.followUpTime || ''}
                    onChange={(e) => setForm({ ...form, followUpTime: e.target.value })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Follow-up Notes
                  </label>
                  <input
                    type="text"
                    value={form.followUpNotes || ''}
                    onChange={(e) => setForm({ ...form, followUpNotes: e.target.value })}
                    placeholder="What to discuss on next follow-up..."
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Meeting Scheduling Date
                  </label>
                  <input
                    type="date"
                    value={form.meetingScheduledDate || ''}
                    onChange={(e) => setForm({ ...form, meetingScheduledDate: e.target.value })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Meeting Time
                  </label>
                  <input
                    type="time"
                    value={form.meetingScheduledTime || ''}
                    onChange={(e) => setForm({ ...form, meetingScheduledTime: e.target.value })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Meeting Type
                  </label>
                  <select
                    value={form.meetingType}
                    onChange={(e) => setForm({ ...form, meetingType: e.target.value as CrmMeetingType })}
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  >
                    {MEETING_TYPES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#3d4a4a] dark:text-[#b4b4be]">
                    Meeting Location / Link
                  </label>
                  <input
                    type="text"
                    value={form.meetingLocationOrLink || ''}
                    onChange={(e) => setForm({ ...form, meetingLocationOrLink: e.target.value })}
                    placeholder="Store address, Google Meet link, etc."
                    className="w-full rounded-xl border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 text-[#0b0b0b] dark:border-[#26262e] dark:bg-[#1a1a20] dark:text-[#f4f4f6]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-[#E3EAEA] pt-4 dark:border-[#26262e]">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="rounded-xl border border-[#E3EAEA] px-4 py-2 font-medium text-[#3d4a4a] hover:bg-[#F4F7F7] dark:border-[#26262e] dark:text-[#b4b4be]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#0b0b0b] px-5 py-2 font-semibold text-white hover:bg-[#1f2937] disabled:opacity-60 dark:bg-[#85CED1] dark:text-[#0C241B]"
                >
                  {saving ? 'Saving...' : editingLead ? 'Update Lead' : 'Save Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lead Detail & Follow-up History Modal */}
      {detailLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E3EAEA] bg-white p-6 shadow-2xl dark:border-[#26262e] dark:bg-[#121215]">
            <div className="flex items-start justify-between border-b border-[#E3EAEA] pb-4 dark:border-[#26262e]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#6b6b6b] dark:text-[#9a9aa6]">
                    {detailLead.leadCode}
                  </span>
                  <span className="rounded-md bg-[#85CED1]/20 px-2 py-0.5 text-[11px] font-bold text-[#0C241B] dark:text-[#85CED1]">
                    {detailLead.storeNo} • {detailLead.storeName}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE[detailLead.status]}`}
                  >
                    {detailLead.status}
                  </span>
                </div>
                <h3 className="mt-1.5 font-serif text-2xl text-[#0b0b0b] dark:text-[#f4f4f6]">
                  {detailLead.leadName}
                </h3>
                <p className="text-xs text-[#6b6b6b] dark:text-[#9a9aa6]">
                  {detailLead.companyOrSalonName ? `${detailLead.companyOrSalonName} • ` : ''}
                  {detailLead.phone}
                  {detailLead.email ? ` • ${detailLead.email}` : ''}
                  {detailLead.city ? ` • ${detailLead.city}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailLead(null)}
                className="rounded-lg p-1.5 text-[#6b6b6b] hover:bg-[#F4F7F7] dark:hover:bg-[#1a1a20]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Lead Details Summary */}
            <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-[#F4F7F7] p-4 text-xs dark:bg-[#1a1a20] sm:grid-cols-3">
              <div>
                <span className="text-[10px] uppercase text-[#6b6b6b]">Lead Type & Source</span>
                <p className="mt-0.5 font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                  {detailLead.leadType} ({detailLead.leadSource})
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase text-[#6b6b6b]">Next Follow-up</span>
                <p className="mt-0.5 font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                  {detailLead.followUpDate || 'Not set'} {detailLead.followUpTime}
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase text-[#6b6b6b]">Meeting Scheduled</span>
                <p className="mt-0.5 font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                  {detailLead.meetingScheduledDate
                    ? `${detailLead.meetingScheduledDate} ${detailLead.meetingScheduledTime} (${detailLead.meetingType})`
                    : detailLead.meetingType}
                </p>
              </div>
              <div className="sm:col-span-3">
                <span className="text-[10px] uppercase text-[#6b6b6b]">Lead Details</span>
                <p className="mt-0.5 text-[#0b0b0b] dark:text-[#f4f4f6]">
                  {detailLead.leadDetails || 'No extra details recorded.'}
                </p>
              </div>
            </div>

            {/* Log New Follow-up / Meeting Form */}
            <form
              onSubmit={handleLogFollowUp}
              className="mt-5 space-y-3 rounded-xl border border-[#E3EAEA] p-4 text-xs dark:border-[#26262e]"
            >
              <h4 className="font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                Log Follow-up / Update Meeting Schedule
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] text-[#6b6b6b]">Action Type</label>
                  <select
                    value={fuActionType}
                    onChange={(e) => setFuActionType(e.target.value as any)}
                    className="w-full rounded-lg border border-[#E3EAEA] bg-[#F4F7F7] px-2.5 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  >
                    <option value="Follow-up">Follow-up</option>
                    <option value="Meeting">Meeting</option>
                    <option value="Call">Call</option>
                    <option value="Note">Note</option>
                    <option value="Status Change">Status Change</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#6b6b6b]">New Status</label>
                  <select
                    value={fuStatus}
                    onChange={(e) => setFuStatus(e.target.value as CrmLeadStatus)}
                    className="w-full rounded-lg border border-[#E3EAEA] bg-[#F4F7F7] px-2.5 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#6b6b6b]">Meeting Type</label>
                  <select
                    value={fuMeetingType}
                    onChange={(e) => setFuMeetingType(e.target.value as CrmMeetingType)}
                    className="w-full rounded-lg border border-[#E3EAEA] bg-[#F4F7F7] px-2.5 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  >
                    {MEETING_TYPES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#6b6b6b]">Next Follow-up Date</label>
                  <input
                    type="date"
                    value={fuNextDate}
                    onChange={(e) => setFuNextDate(e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAEA] bg-[#F4F7F7] px-2.5 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#6b6b6b]">Meeting Scheduling Date</label>
                  <input
                    type="date"
                    value={fuMeetingDate}
                    onChange={(e) => setFuMeetingDate(e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAEA] bg-[#F4F7F7] px-2.5 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#6b6b6b]">Meeting Time</label>
                  <input
                    type="time"
                    value={fuMeetingTime}
                    onChange={(e) => setFuMeetingTime(e.target.value)}
                    className="w-full rounded-lg border border-[#E3EAEA] bg-[#F4F7F7] px-2.5 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                  />
                </div>
              </div>
              <div>
                <textarea
                  rows={2}
                  required
                  value={fuNotes}
                  onChange={(e) => setFuNotes(e.target.value)}
                  placeholder="Enter follow-up / meeting discussion notes..."
                  className="w-full rounded-lg border border-[#E3EAEA] bg-[#F4F7F7] px-3 py-2 dark:border-[#26262e] dark:bg-[#1a1a20]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loggingFollowUp}
                  className="rounded-xl bg-[#0b0b0b] px-4 py-2 font-semibold text-white hover:bg-[#1f2937] disabled:opacity-60 dark:bg-[#85CED1] dark:text-[#0C241B]"
                >
                  {loggingFollowUp ? 'Saving...' : 'Save Follow-up Log'}
                </button>
              </div>
            </form>

            {/* History Timeline */}
            <div className="mt-5 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6b6b6b]">
                Follow-up & Meeting History ({detailLead.followUpHistory?.length || 0})
              </h4>
              {(!detailLead.followUpHistory || detailLead.followUpHistory.length === 0) ? (
                <p className="text-xs text-[#9aa5a5]">No follow-up history logged yet.</p>
              ) : (
                <div className="space-y-2">
                  {detailLead.followUpHistory.map((log, idx) => (
                    <div
                      key={log._id || idx}
                      className="rounded-xl border border-[#E3EAEA] bg-[#F9FBFB] p-3 text-xs dark:border-[#26262e] dark:bg-[#1a1a20]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#0b0b0b] dark:text-[#f4f4f6]">
                          {log.actionType}
                          {log.meetingType && log.meetingType !== 'None' ? ` (${log.meetingType})` : ''}
                        </span>
                        <span className="text-[11px] text-[#6b6b6b] dark:text-[#9a9aa6]">
                          {log.date} • by {log.loggedByName}
                        </span>
                      </div>
                      <p className="mt-1 text-[#3d4a4a] dark:text-[#b4b4be]">{log.notes}</p>
                      {log.nextFollowUpDate && (
                        <p className="mt-1 text-[10px] text-amber-700 dark:text-amber-400">
                          Next Follow-up: {log.nextFollowUpDate}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
