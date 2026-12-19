import React from 'react';
import { Shield, Eye, Lock, Bell, UserCheck, CreditCard, Mail, Database, Truck, Ban } from 'lucide-react';
import {
  LegalLayout, LegalSection, Callout, BulletList, Panel, EmailLink, ContactCard,
} from './legal/LegalLayout';

const sections: LegalSection[] = [
  {
    id: 'collection',
    title: 'Collection and Use of Personal Information',
    icon: <Eye />,
    content: (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Panel title="What we collect">
          <BulletList items={['Full name', 'Phone number', 'Email address', 'Delivery address', 'Order history']} />
        </Panel>
        <Panel title="We use it only to">
          <BulletList
            items={[
              'Process and fulfil your orders.',
              'Provide customer support.',
              'Prevent fraudulent transactions.',
              'Send promotional offers and marketing communications with your consent.',
            ]}
          />
        </Panel>
      </div>
    ),
  },
  {
    id: 'protection',
    title: 'Data Protection and Privacy',
    icon: <Lock />,
    content: (
      <>
        <p>
          We handle personal data in accordance with the <strong>Digital Personal Data Protection Act, 2023</strong>,
          and our Privacy Policy.
        </p>
        <Callout tone="sage">
          We share personal data only with service providers necessary to fulfil your order, such as payment gateways
          and courier partners, or where required by law.
        </Callout>
      </>
    ),
  },
  {
    id: 'marketing',
    title: 'Marketing Communications',
    icon: <Bell />,
    content: <p>You may unsubscribe from marketing messages at any time.</p>,
  },
  {
    id: 'rights',
    title: 'Your Personal Data Rights',
    icon: <UserCheck />,
    content: (
      <>
        <p>You may request:</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { icon: <Database className="w-4 h-4" />, label: 'Access', desc: 'Access to your personal data.' },
            { icon: <UserCheck className="w-4 h-4" />, label: 'Correction', desc: 'Correction of your personal information.' },
            { icon: <Ban className="w-4 h-4" />, label: 'Deletion', desc: 'Deletion of your personal data.' },
          ].map(({ icon, label, desc }) => (
            <div
              key={label}
              className="rounded-[4px] border border-[#e6e6e6] bg-[#f3f3f1] p-4 dark:border-[#262626] dark:bg-[#171717]"
            >
              <div className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-[#0b0b0b] bg-white text-[#0b0b0b] dark:border-[#f2f2f2] dark:bg-[#0b0b0b] dark:text-[#f2f2f2]">
                {icon}
              </div>
              <p className="font-['Marcellus',Georgia,'Times_New_Roman',serif] text-sm uppercase text-[#0b0b0b] dark:text-[#f2f2f2]">
                {label}
              </p>
              <p className="mt-1 text-xs text-[#6b6b6b] dark:text-[#9a9a9a]">{desc}</p>
            </div>
          ))}
        </div>
        <p>
          To submit a request, please contact <EmailLink />.
        </p>
      </>
    ),
  },
  {
    id: 'payment',
    title: 'Payment Information',
    icon: <CreditCard />,
    content: (
      <>
        <p>Online payments are processed through our payment partner, <strong>Razorpay</strong>.</p>
        <Callout>We do not store your debit or credit card details.</Callout>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Contact Information',
    icon: <Mail />,
    content: <ContactCard />,
  },
];

export const PrivacyPolicy: React.FC = () => (
  <LegalLayout
    icon={<Shield />}
    title="Privacy Policy"
    updated="05 October 2026"
    intro={
      <>
        How Zulynz Beauty Global Private Limited collects, uses and protects your personal information when you use
        www.hydra24n.com and shop with Hydra 24n.
      </>
    }
    highlights={[
      { icon: <Lock />, title: 'DPDP Act, 2023', desc: 'Your data handled lawfully' },
      { icon: <Truck />, title: 'Shared Only to Deliver', desc: 'Payment & courier partners' },
      { icon: <CreditCard />, title: 'No Card Storage', desc: 'Payments secured by Razorpay' },
    ]}
    sections={sections}
  />
);
