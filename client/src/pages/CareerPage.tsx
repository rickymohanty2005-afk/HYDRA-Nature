import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  X,
  Upload,
  FileText,
  Link as LinkIcon,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { careerService } from '../services/careerService';
import { Career } from '../types';

const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const DETAIL = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const WRAP = 'mx-auto w-full max-w-[1440px] px-[max(4vw,16px)]';
const LABEL = `${DETAIL} text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]`;

export const CareerPage: React.FC = () => {
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDepartment, setSelectedDepartment] = useState('All');

  // Application Modal state
  const [selectedJob, setSelectedJob] = useState<Career | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [coverLetter, setCoverLetter] = useState('');

  // Resume Upload state
  const [resumeMode, setResumeMode] = useState<'upload' | 'link'>('upload');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeUrl, setResumeUrl] = useState('');
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadedResumeInfo, setUploadedResumeInfo] = useState<{
    originalName: string;
    url: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{ success?: boolean; message?: string }>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchCareers = async () => {
    try {
      setLoading(true);
      const data = await careerService.getAll({ all: false });
      setCareers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching careers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchCareers();
  }, []);

  const departments = [
    'All',
    ...Array.from(new Set(careers.map((c) => c.department).filter(Boolean))),
  ];

  const filteredCareers =
    selectedDepartment === 'All'
      ? careers
      : careers.filter((c) => c.department === selectedDepartment);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      setSubmitStatus({
        success: false,
        message: 'File size exceeds 15MB limit. Please upload a smaller document.',
      });
      return;
    }

    setResumeFile(file);
    setSubmitStatus({});
    setUploadingResume(true);

    try {
      const uploadRes = await careerService.uploadResume(file);
      if (uploadRes.success && (uploadRes.resumeUrl || uploadRes.relativeUrl)) {
        const finalUrl = uploadRes.resumeUrl || uploadRes.relativeUrl;
        setResumeUrl(finalUrl);
        setUploadedResumeInfo({
          originalName: file.name,
          url: finalUrl,
        });
      }
    } catch (err: any) {
      console.error('Resume upload error:', err);
      setSubmitStatus({
        success: false,
        message: err.response?.data?.message || err.message || 'Failed to upload resume file.',
      });
      setResumeFile(null);
    } finally {
      setUploadingResume(false);
    }
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;

    let finalResumeUrl = resumeUrl.trim();

    if (resumeMode === 'upload' && resumeFile && !finalResumeUrl) {
      setUploadingResume(true);
      try {
        const uploadRes = await careerService.uploadResume(resumeFile);
        finalResumeUrl = uploadRes.resumeUrl || uploadRes.relativeUrl;
        setResumeUrl(finalResumeUrl);
      } catch {
        setUploadingResume(false);
        setSubmitStatus({
          success: false,
          message: 'Please upload your resume before submitting.',
        });
        return;
      }
      setUploadingResume(false);
    }

    if (!finalResumeUrl) {
      setSubmitStatus({
        success: false,
        message: 'Please attach your resume file or provide a valid resume link.',
      });
      return;
    }

    setSubmitting(true);
    setSubmitStatus({});

    try {
      const res = await careerService.apply({
        careerId: selectedJob._id,
        jobTitle: selectedJob.title,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        resumeUrl: finalResumeUrl,
        portfolioUrl: portfolioUrl.trim() || undefined,
        coverLetter: coverLetter.trim() || undefined,
      });

      setSubmitStatus({
        success: true,
        message:
          res.message ||
          'Application submitted successfully. Our talent team will review your application.',
      });

      setTimeout(() => {
        setSelectedJob(null);
        setFullName('');
        setEmail('');
        setPhone('');
        setResumeUrl('');
        setResumeFile(null);
        setUploadedResumeInfo(null);
        setPortfolioUrl('');
        setCoverLetter('');
        setSubmitStatus({});
      }, 3000);
    } catch (err: any) {
      setSubmitStatus({
        success: false,
        message:
          err.response?.data?.message ||
          err.message ||
          'Submission failed. Please check your inputs.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-[6px] border border-[#e6e6e6] bg-white px-3.5 py-2.5 text-[15px] text-[#0b0b0b] placeholder:text-[#8a8a8a] focus:border-[#0b0b0b] focus:outline-none transition-colors';

  return (
    <div className={`${DETAIL} w-full bg-[#FAF8F5] text-[#0b0b0b]`}>
      {/* 1. CAREERS HEADER + PICTURE (.sh — matching AboutPage & prototype vCareers) */}
      <section
        className={`${WRAP} grid grid-cols-1 items-end gap-[6vw] pb-14 pt-16 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]`}
      >
        <div>
          <p className={`${LABEL} m-0`}>
            <Link to="/about" className="hover:text-[#0b0b0b] hover:underline">
              About Us
            </Link>{' '}
            / Careers
          </p>
          <h1
            className={`${HEAD} mb-5 mt-2.5 text-[clamp(40px,5vw,72px)] font-normal uppercase leading-none tracking-[0.01em] [text-wrap:balance]`}
          >
            Careers
          </h1>
          <p className="m-0 max-w-[32em] text-[clamp(18px,1.6vw,22px)] leading-[1.5]">
            Passionate about skincare? Join our growing team and build your future with Hydra 24n
            across formulation, salon education, sales, and customer care.
          </p>
          <div className="mt-8">
            <a
              href="#openings"
              className={`${TECH} inline-flex min-h-[52px] items-center justify-center rounded-[10px] border border-[#0b0b0b] bg-[#0b0b0b] px-6 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-transparent hover:text-[#0b0b0b]`}
            >
              View open roles
            </a>
          </div>
        </div>

     
      </section>

      {/* 2. CURRENT OPENINGS (ruled editorial rows matching AboutPage's .w5 / .alist) */}
      <section id="openings" className={`${WRAP} pb-24 pt-6`}>
        <div className="flex flex-col justify-between gap-6 border-t border-[#e6e6e6] pb-8 pt-12 md:flex-row md:items-end">
          <div>
            <p className={`${LABEL} m-0`}>Open positions</p>
            <h2
              className={`${HEAD} mb-0 mt-2 text-[clamp(28px,3.2vw,44px)] font-normal uppercase leading-none`}
            >
              Current openings
            </h2>
          </div>

          {departments.length > 2 && (
            <div className="flex flex-wrap gap-2">
              {departments.map((dept) => {
                const active = selectedDepartment === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setSelectedDepartment(dept)}
                    aria-pressed={active}
                    className={`${TECH} inline-flex min-h-[40px] items-center rounded-full border px-4 text-[12px] font-semibold uppercase tracking-[0.07em] transition-colors ${
                      active
                        ? 'border-[#0b0b0b] bg-[#0b0b0b] text-white'
                        : 'border-[#e6e6e6] bg-white text-[#0b0b0b] hover:border-[#0b0b0b]'
                    }`}
                  >
                    {dept}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {loading ? (
          <div className="border-t border-[#0b0b0b]">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="grid animate-pulse grid-cols-1 gap-4 border-b border-[#e6e6e6] py-8 md:grid-cols-[minmax(180px,1fr)_minmax(0,2fr)_auto]"
              >
                <div className="h-4 w-28 rounded bg-[#e6e6e6]" />
                <div className="space-y-3">
                  <div className="h-7 w-1/2 rounded bg-[#e6e6e6]" />
                  <div className="h-4 w-3/4 rounded bg-[#e6e6e6]" />
                </div>
                <div className="h-12 w-32 rounded-[10px] bg-[#e6e6e6]" />
              </div>
            ))}
          </div>
        ) : filteredCareers.length > 0 ? (
          <div className="border-t border-[#0b0b0b]">
            {filteredCareers.map((job) => (
              <article
                key={job._id}
                className="group grid grid-cols-1 items-start gap-6 border-b border-[#e6e6e6] py-9 md:grid-cols-[minmax(180px,1fr)_minmax(0,2.2fr)_auto] md:gap-[4vw]"
              >
                {/* Left meta column */}
                <div className="space-y-1.5">
                  <p className={`${LABEL} m-0 text-[#0b0b0b]`}>{job.department}</p>
                  <p className="m-0 text-[14px] text-[#6b6b6b]">{job.location}</p>
                  <p className={`${TECH} m-0 text-[13px] uppercase tracking-[0.05em] text-[#6b6b6b]`}>
                    {job.type}
                    {job.experience ? ` · ${job.experience}` : ''}
                  </p>
                </div>

                {/* Middle role details */}
                <div>
                  <h3
                    className={`${HEAD} mb-2.5 mt-0 text-[clamp(24px,2.4vw,32px)] font-normal uppercase leading-[1.1] transition-transform duration-300 group-hover:translate-x-1`}
                  >
                    {job.title}
                  </h3>
                  <p className="m-0 max-w-[60ch] text-[16px] leading-[1.6] text-[#6b6b6b]">
                    {job.description}
                  </p>
                  {job.requirements && job.requirements.length > 0 && (
                    <ul className="mb-0 mt-4 list-disc space-y-1 pl-5 text-[14px] leading-[1.55] text-[#6b6b6b]">
                      {job.requirements.slice(0, 3).map((req, idx) => (
                        <li key={idx}>{req}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Right apply button */}
                <div className="md:self-center">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedJob(job);
                      setSubmitStatus({});
                      setResumeFile(null);
                      setUploadedResumeInfo(null);
                    }}
                    className={`${TECH} inline-flex min-h-[52px] items-center justify-center rounded-[10px] border border-[#0b0b0b] bg-transparent px-6 text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0b0b0b] transition-colors hover:bg-[#0b0b0b] hover:text-white`}
                  >
                    Apply →
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="border-t border-[#0b0b0b] py-16">
            <h3 className={`${HEAD} m-0 text-[26px] font-normal uppercase`}>
              No open positions right now
            </h3>
            <p className="mt-3 max-w-[56ch] text-[16px] leading-[1.6] text-[#6b6b6b]">
              We don’t have openings matching this filter right now, but we are always glad to hear
              from passionate people. Write to us at{' '}
              <a href="mailto:care@hydra24n.com" className="text-[#0b0b0b] underline">
                care@hydra24n.com
              </a>
              .
            </p>
          </div>
        )}

        <p className="m-0 pt-10 text-[13px] text-[#6b6b6b]">
          Questions about careers at Zulynz Beauty Global Pvt Ltd? Email{' '}
          <a href="mailto:care@hydra24n.com" className="underline">
            care@hydra24n.com
          </a>
          .
        </p>
      </section>

      {/* 3. APPLICATION MODAL */}
      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="relative my-8 w-full max-w-xl rounded-[10px] border border-[#e6e6e6] bg-[#FAF8F5] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedJob(null)}
              className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-[#e6e6e6] bg-white text-[#0b0b0b] transition-colors hover:border-[#0b0b0b]"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-6 border-b border-[#0b0b0b] pb-4 pr-10">
              <span className={LABEL}>Application form</span>
              <h3 className={`${HEAD} mb-1 mt-1.5 text-[28px] font-normal uppercase leading-tight`}>
                {selectedJob.title}
              </h3>
              <p className="m-0 text-[13px] text-[#6b6b6b]">
                {selectedJob.department} · {selectedJob.location} · {selectedJob.type}
              </p>
            </div>

            {submitStatus.success ? (
              <div className="space-y-3 rounded-[6px] border border-[#0b0b0b] bg-white p-8 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10" />
                <h4 className={`${HEAD} m-0 text-[24px] font-normal uppercase`}>
                  Application received
                </h4>
                <p className="mx-auto m-0 max-w-md text-[15px] leading-[1.6] text-[#6b6b6b]">
                  {submitStatus.message}
                </p>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="grid gap-4">
                <div className="grid gap-1.5">
                  <label htmlFor="caName" className={LABEL}>
                    Full name *
                  </label>
                  <input
                    id="caName"
                    type="text"
                    required
                    placeholder="e.g. Priyanshu Mohanty"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <label htmlFor="caEmail" className={LABEL}>
                      Email *
                    </label>
                    <input
                      id="caEmail"
                      type="email"
                      required
                      placeholder="candidate@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <label htmlFor="caPhone" className={LABEL}>
                      Mobile number *
                    </label>
                    <input
                      id="caPhone"
                      type="tel"
                      required
                      placeholder="+91"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Resume Upload or Link */}
                <div className="space-y-3 rounded-[6px] border border-[#e6e6e6] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={LABEL}>Resume / CV *</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setResumeMode('upload')}
                        className={`${TECH} rounded-[6px] border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] ${
                          resumeMode === 'upload'
                            ? 'border-[#0b0b0b] bg-[#0b0b0b] text-white'
                            : 'border-[#e6e6e6] text-[#6b6b6b]'
                        }`}
                      >
                        Upload file
                      </button>
                      <button
                        type="button"
                        onClick={() => setResumeMode('link')}
                        className={`${TECH} rounded-[6px] border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] ${
                          resumeMode === 'link'
                            ? 'border-[#0b0b0b] bg-[#0b0b0b] text-white'
                            : 'border-[#e6e6e6] text-[#6b6b6b]'
                        }`}
                      >
                        Paste link
                      </button>
                    </div>
                  </div>

                  {resumeMode === 'upload' ? (
                    <div>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                        className="hidden"
                      />

                      {uploadedResumeInfo ? (
                        <div className="flex items-center justify-between rounded-[6px] border border-[#0b0b0b] bg-[#FAF8F5] p-3">
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <FileText className="h-4 w-4 shrink-0" />
                            <div className="truncate">
                              <p className="m-0 truncate text-[14px] font-medium">
                                {uploadedResumeInfo.originalName}
                              </p>
                              <p className="m-0 flex items-center gap-1 text-[12px] text-[#6b6b6b]">
                                <Check className="h-3 w-3" /> Uploaded
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setResumeFile(null);
                              setUploadedResumeInfo(null);
                              setResumeUrl('');
                              if (fileInputRef.current) fileInputRef.current.value = '';
                            }}
                            className="text-[12px] underline"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex w-full flex-col items-center gap-1.5 rounded-[6px] border border-dashed border-[#6b6b6b] bg-[#FAF8F5] p-5 text-center transition-colors hover:border-[#0b0b0b]"
                        >
                          {uploadingResume ? (
                            <>
                              <Loader2 className="h-5 w-5 animate-spin" />
                              <span className="text-[13px] text-[#6b6b6b]">Uploading resume…</span>
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4" />
                              <span className={`${TECH} text-[14px] font-medium`}>
                                Click to attach Resume / CV
                              </span>
                              <span className="text-[12px] text-[#6b6b6b]">
                                PDF, DOC, DOCX up to 15MB
                              </span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="relative">
                      <LinkIcon className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6b6b6b]" />
                      <input
                        type="url"
                        placeholder="https://drive.google.com/your-resume-link"
                        value={resumeUrl}
                        onChange={(e) => {
                          setResumeUrl(e.target.value);
                          setUploadedResumeInfo(null);
                        }}
                        className={`${inputClass} pl-9`}
                      />
                    </div>
                  )}
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="caPort" className={LABEL}>
                    Portfolio / LinkedIn (Optional)
                  </label>
                  <input
                    id="caPort"
                    type="url"
                    placeholder="https://linkedin.com/in/username"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="caMsg" className={LABEL}>
                    Tell us about yourself
                  </label>
                  <textarea
                    id="caMsg"
                    rows={3}
                    placeholder="Share your experience and why you want to join Hydra 24n…"
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    className={`${inputClass} min-h-[96px] resize-y`}
                  />
                </div>

                {submitStatus.message && !submitStatus.success && (
                  <div className="flex items-center gap-2 rounded-[6px] border border-red-300 bg-red-50 p-3 text-[13px] text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{submitStatus.message}</span>
                  </div>
                )}

                <div className="flex flex-wrap justify-end gap-3 border-t border-[#e6e6e6] pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedJob(null)}
                    className={`${TECH} min-h-[48px] rounded-[10px] border border-[#e6e6e6] bg-white px-5 text-[13px] font-semibold uppercase tracking-[0.08em] hover:border-[#0b0b0b]`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || uploadingResume}
                    className={`${TECH} inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] border border-[#0b0b0b] bg-[#0b0b0b] px-6 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-transparent hover:text-[#0b0b0b] disabled:opacity-50`}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Submitting…</span>
                      </>
                    ) : (
                      <span>Send application</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CareerPage;
