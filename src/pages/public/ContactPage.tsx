import React, { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { PublicLayout } from '../../components/PublicLayout';

export function ContactPage() {
  const { settings, submitInquiry } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || phone.trim().length < 8 || message.trim().length < 5) {
      setError('សូមបំពេញឈ្មោះ លេខទូរស័ព្ទ និងខ្លឹមសារសារឱ្យបានគ្រប់គ្រាន់។');
      return;
    }
    setError('');
    submitInquiry({
      name: name.trim(),
      phone: phone.trim(),
      subject: subject.trim() || 'សំណួរទូទៅ',
      message: message.trim(),
    });
    setName('');
    setPhone('');
    setSubject('');
    setMessage('');
    setSubmitted(true);
  };

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-10">
        <div className="space-y-2 pb-6 border-b border-[#E6E2D8]">
          <p className="text-xs font-medium text-[#78716C]">ទំនាក់ទំនង និងទីតាំងហាង</p>
          <h1 className="text-3xl font-bold text-[#1C1917]">ទាក់ទងមកកាន់ {settings.shopName}</h1>
          <p className="text-sm text-[#57534E]">
            សម្រាប់ការបញ្ជាទិញចំនួនច្រើន កម្មវិធីជួបជុំ ឬសំណួរអំពីការដឹកជញ្ជូន សូមទាក់ទងមកយើងខ្ញុំផ្ទាល់។
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Details + Delivery Zones */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#E6E2D8] rounded-2xl p-6 space-y-5">
              <h2 className="text-base font-bold text-[#1C1917]">ព័ត៌មានទីតាំង</h2>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#B4401E] mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#1C1917]">អាសយដ្ឋាន</p>
                    <p className="text-[#57534E] mt-0.5">{settings.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#B4401E] mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#1C1917]">ទូរស័ព្ទ / Telegram</p>
                    <p className="text-[#57534E] font-mono mt-0.5">{settings.phone}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#B4401E] mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#1C1917]">អ៊ីមែល</p>
                    <p className="text-[#57534E] font-mono mt-0.5">{settings.email}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#B4401E] mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#1C1917]">ម៉ោងធ្វើការ</p>
                    <p className="text-[#57534E] mt-0.5">{settings.openingHours}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E6E2D8] rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-bold text-[#1C1917]">តំបន់ដឹកជញ្ជូនរហ័សនៅភ្នំពេញ</h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {settings.deliveryZones.join(' · ')}
              </p>
              {/* Clean architectural stylized location graphic */}
              <div className="mt-3 rounded-xl border border-[#E6E2D8] bg-[#F3F1EC] p-5 space-y-2">
                <p className="text-xs font-mono text-[#78716C]">11.5476° N, 104.9225° E</p>
                <p className="text-sm font-semibold text-[#1C1917]">បឹងកេងកង ១ · រាជធានីភ្នំពេញ</p>
                <p className="text-xs text-[#57534E]">
                  អាចមកទទួលដោយផ្ទាល់នៅមុខហាង ឬកុម្ម៉ង់ដឹកជញ្ជូនក្នុងរយៈពេល ៣០-៤៥ នាទី។
                </p>
              </div>
            </div>
          </div>

          {/* Contact Inquiry Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-7 bg-white border border-[#E6E2D8] rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="text-lg font-bold text-[#1C1917]">ផ្ញើសារមកកាន់ហាង</h2>

            {submitted && (
              <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#15803D]">
                សាររបស់លោកអ្នកត្រូវបានបញ្ជូនដោយជោគជ័យ! ក្រុមការងារនឹងទាក់ទងត្រឡប់ទៅវិញឆាប់ៗ។
              </div>
            )}

            {error && (
              <div role="alert" className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="contact-name" className="block text-sm font-medium text-[#1C1917]">
                  ឈ្មោះរបស់លោកអ្នក *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ឧ. វណ្ណា"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-phone" className="block text-sm font-medium text-[#1C1917]">
                  លេខទូរស័ព្ទ *
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="012 345 678"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-subject" className="block text-sm font-medium text-[#1C1917]">
                ប្រធានបទ
              </label>
              <input
                id="contact-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="ឧ. កុម្ម៉ង់ឈុតជួបជុំសម្រាប់ក្រុមហ៊ុន"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-message" className="block text-sm font-medium text-[#1C1917]">
                ខ្លឹមសារសារ *
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="សរសេរសំណួរ ឬព័ត៌មានដែលលោកអ្នកត្រូវការ..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>ផ្ញើសារទំនាក់ទំនង</span>
            </button>
          </form>
        </div>
      </section>
    </PublicLayout>
  );
}
