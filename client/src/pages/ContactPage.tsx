import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Plus, Minus } from 'lucide-react';

const WEB3FORMS_ACCESS_KEY = 'c4703339-dfac-4280-9bfe-d11f69b2605a';

const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const DETAIL = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const WRAP = 'mx-auto w-full max-w-[1440px] px-[max(4vw,16px)]';
const LABEL = `${DETAIL} text-[12px] font-medium uppercase tracking-[0.09em] text-[#6b6b6b]`;

export const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });

  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMessage('');
    setErrorMessage('');

    try {
      const form = new FormData();
      form.append('access_key', WEB3FORMS_ACCESS_KEY);
      form.append('name', formData.name);
      form.append('email', formData.email);
      form.append('phone', formData.phone);
      form.append('subject', formData.subject || 'General Skincare Inquiry — Hydra');
      form.append('message', formData.message);
      form.append('botcheck', '');

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: form,
      });

      const data = await response.json();

      if (data.success) {
        setSuccessMessage(
          'Thank you. Your message has been sent — our skincare advisors will reply within 24 hours.'
        );
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
      } else {
        setErrorMessage(
          data.message || 'Submission failed. Please check your details and try again.'
        );
      }
    } catch {
      setErrorMessage('Network error — please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const faqs = [
    {
      q: 'Are Hydra formulations suitable for extremely sensitive skin?',
      a: 'Yes. All our products are formulated strictly without parabens, synthetic fragrances, phthalates, or harsh sulfates. They undergo dermatological patch testing on sensitive skin panels before release.',
    },
    {
      q: 'How long does express shipping take across India?',
      a: 'Orders placed before 2 PM IST are dispatched on the same business day. Delivery takes 2–4 business days for major metro cities and 4–6 days for non-metro destinations.',
    },
    {
      q: 'Can I use Hydra Glow Serum with Hydra Sunscreen Gel together?',
      a: 'Absolutely. We recommend layering the Hydra Glow Serum onto clean skin first, followed by Hydra Nourish Cream, and finishing with Hydra Sunscreen Gel as your daily daytime shield.',
    },
    {
      q: 'What is your return policy?',
      a: 'We offer a transparent return and exchange policy for damaged, leaking, wrong, or unopened items. Contact us with your order number to initiate a return.',
    },
  ];

  const inputClass =
    'w-full rounded-[6px] border border-[#e6e6e6] bg-white px-3.5 py-3 text-[15px] text-[#0b0b0b] placeholder:text-[#8a8a8a] focus:border-[#0b0b0b] focus:outline-none transition-colors';

  return (
    <div className={`${DETAIL} w-full bg-[#FAF8F5] text-[#0b0b0b]`}>
      {/* 1. HEADER + PICTURE (.sh — matching AboutPage) */}
      <section
        className={`${WRAP} grid grid-cols-1 items-end gap-[6vw] pb-14 pt-16 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]`}
      >
        <div>
          <p className={`${LABEL} m-0`}>
            <Link to="/" className="hover:text-[#0b0b0b] hover:underline">
              Home
            </Link>{' '}
            / Contact
          </p>
          <h1
            className={`${HEAD} mb-5 mt-2.5 text-[clamp(40px,5vw,72px)] font-normal uppercase leading-none tracking-[0.01em] [text-wrap:balance]`}
          >
            Get in touch
          </h1>
          <p className="m-0 max-w-[32em] text-[clamp(18px,1.6vw,22px)] leading-[1.5]">
            Questions about our formulations, your skin, salon partnerships, or an existing order?
            Write to us and our team will reply within 24 business hours.
          </p>
        </div>

      </section>

      {/* 2. CONTACT DETAILS & FORM SPLIT */}
      <section className={WRAP}>
        <div className="grid grid-cols-1 gap-12 border-t border-[#0b0b0b] py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-[6vw]">
          {/* Left: Ruled Contact Facts Table (matching AboutPage Organization Facts) */}
          <div>
            <h2
              className={`${HEAD} mb-4 mt-0 text-[clamp(26px,2.8vw,38px)] font-normal uppercase leading-[1.08]`}
            >
              Direct channels
            </h2>
            <p className="mb-8 mt-0 max-w-[44ch] text-[16px] leading-[1.6] text-[#6b6b6b]">
              Our customer care and dermatological advisors are available Monday through Saturday.
            </p>

            <table className="w-full border-collapse text-[15px]">
              <tbody>
                <tr>
                  <th className="w-[34%] border-t border-[#e6e6e6] py-3.5 pr-4 text-left align-top text-[12px] font-medium uppercase tracking-[0.08em] text-[#6b6b6b]">
                    Phone
                  </th>
                  <td className="border-b border-t border-[#e6e6e6] py-3.5">
                    <a
                      href="tel:+918117969889"
                      className={`${TECH} text-[16px] font-medium hover:underline`}
                    >
                      +91 81179 69889
                    </a>
                  </td>
                </tr>
                <tr>
                  <th className="w-[34%] py-3.5 pr-4 text-left align-top text-[12px] font-medium uppercase tracking-[0.08em] text-[#6b6b6b]">
                    Email
                  </th>
                  <td className="border-b border-[#e6e6e6] py-3.5">
                    <a
                      href="mailto:care@hydra24n.com"
                      className={`${TECH} text-[16px] font-medium hover:underline`}
                    >
                      care@hydra24n.com
                    </a>
                  </td>
                </tr>
                <tr>
                  <th className="w-[34%] py-3.5 pr-4 text-left align-top text-[12px] font-medium uppercase tracking-[0.08em] text-[#6b6b6b]">
                    Corporate office
                  </th>
                  <td className="border-b border-[#e6e6e6] py-3.5 leading-[1.55]">
                    <a
                      href="https://www.google.com/maps/search/?api=1&query=Shop%20no%203%2C%20Sector%20-%2030E%2C%20Near%20Gazania%20Banquet%2C%20Rohtak%2C%20HR%20-%20124001%2C%20India"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Shop no 3, Sector - 30E, Near Gazania Banquet, Rohtak, HR - 124001 (India)
                    </a>
                  </td>
                </tr>
                <tr>
                  <th className="w-[34%] py-3.5 pr-4 text-left align-top text-[12px] font-medium uppercase tracking-[0.08em] text-[#6b6b6b]">
                    Branch office
                  </th>
                  <td className="border-b border-[#e6e6e6] py-3.5 leading-[1.55]">
                    <a
                      href="https://www.google.com/maps/search/?api=1&query=Plot%20no.%204270%2C%20Ghatikia%2C%20Kalinga%20nagar%2C%20Khorda%2C%20Odisha%20-%20751029"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Plot no. 4270, Ghatikia, Kalinga nagar, Khorda, Odisha - 751029
                    </a>
                  </td>
                </tr>
                <tr>
                  <th className="w-[34%] py-3.5 pr-4 text-left align-top text-[12px] font-medium uppercase tracking-[0.08em] text-[#6b6b6b]">
                    Response time
                  </th>
                  <td className="border-b border-[#e6e6e6] py-3.5 text-[#6b6b6b]">
                    Within 24 business hours
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Right: Editorial Contact Form */}
          <div>
            <h2
              className={`${HEAD} mb-6 mt-0 text-[clamp(26px,2.8vw,38px)] font-normal uppercase leading-[1.08]`}
            >
              Send a message
            </h2>

            <form onSubmit={handleSubmit} className="grid gap-5">
              <input type="checkbox" name="botcheck" className="hidden" aria-hidden="true" />

              <div className="grid gap-1.5">
                <label htmlFor="cName" className={LABEL}>
                  Full name *
                </label>
                <input
                  id="cName"
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Sneha Patel"
                  value={formData.name}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <label htmlFor="cEmail" className={LABEL}>
                    Email *
                  </label>
                  <input
                    id="cEmail"
                    type="email"
                    name="email"
                    required
                    placeholder="e.g. sneha@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label htmlFor="cPhone" className={LABEL}>
                    Mobile number
                  </label>
                  <input
                    id="cPhone"
                    type="tel"
                    name="phone"
                    placeholder="+91"
                    value={formData.phone}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="cSubject" className={LABEL}>
                  Subject / Concern *
                </label>
                <input
                  id="cSubject"
                  type="text"
                  name="subject"
                  required
                  placeholder="e.g. Skincare routine recommendation"
                  value={formData.subject}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="cMsg" className={LABEL}>
                  Message *
                </label>
                <textarea
                  id="cMsg"
                  rows={4}
                  name="message"
                  required
                  placeholder="Write your questions or feedback…"
                  value={formData.message}
                  onChange={handleChange}
                  className={`${inputClass} min-h-[120px] resize-y`}
                />
              </div>

              {successMessage && (
                <div className="flex items-start gap-2.5 rounded-[6px] border border-[#0b0b0b] bg-white p-4 text-[14px]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div className="rounded-[6px] border border-red-300 bg-red-50 p-4 text-[14px] text-red-700">
                  {errorMessage}
                </div>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className={`${TECH} inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#0b0b0b] bg-[#0b0b0b] px-7 text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-transparent hover:text-[#0b0b0b] disabled:opacity-50 sm:w-auto`}
                >
                  {loading ? 'Sending message…' : 'Send message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 3. FAQ SECTION (matching AboutPage's 5W2H two-column rhythm) */}
      <section className={`${WRAP} border-t border-[#e6e6e6] pb-24 pt-14`}>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(180px,1fr)_minmax(0,2.2fr)] md:gap-[4vw]">
          <div>
            <p className={`${LABEL} m-0`}>Common questions</p>
            <h2
              className={`${HEAD} mb-0 mt-2 text-[clamp(28px,3vw,44px)] font-normal uppercase leading-none`}
            >
              FAQ
            </h2>
          </div>

          <div className="border-t border-[#0b0b0b]">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="border-b border-[#e6e6e6]">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left"
                  >
                    <span className={`${TECH} text-[17px] font-medium leading-[1.35]`}>
                      {faq.q}
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e6e6e6]">
                      {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </button>
                  {isOpen && (
                    <p className="m-0 max-w-[62ch] pb-6 text-[16px] leading-[1.65] text-[#6b6b6b]">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ContactPage;
