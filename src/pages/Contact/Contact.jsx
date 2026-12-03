import { useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2, ExternalLink } from 'lucide-react';
import PageWrapper from '../../layouts/PageWrapper';

const RESTAURANT_ADDRESS = '123 Nguyễn Huệ, Quận 1, TP.HCM';
const GOOGLE_MAPS_EMBED_URL = `https://maps.google.com/maps?q=${encodeURIComponent(RESTAURANT_ADDRESS)}&hl=vi&z=16&output=embed`;
const GOOGLE_MAPS_EXTERNAL_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(RESTAURANT_ADDRESS)}`;

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = (e) => { e.preventDefault(); setSubmitted(true); };

  const contactInfo = [
    { icon: MapPin, label: 'Địa chỉ', value: RESTAURANT_ADDRESS, color: 'bg-orange-100 text-orange-700 dark:bg-primary/20 dark:text-primary-light' },
    { icon: Phone, label: 'Điện thoại', value: '0359 537 981', color: 'bg-blue-100 text-blue-800 dark:bg-secondary/25 dark:text-sky-300' },
    { icon: Mail, label: 'Email', value: 'datt32285@gmail.com', color: 'bg-amber-100 text-amber-800 dark:bg-accent/20 dark:text-accent' },
    { icon: Clock, label: 'Giờ mở cửa', value: 'T2-T6: 10:00-22:00 | T7-CN: 09:00-23:00', color: 'bg-emerald-100 text-emerald-800 dark:bg-success/20 dark:text-emerald-300' },
  ];

  return (
    <PageWrapper>
      {/* Hero */}
      <section className="relative pt-28 pb-16 bg-gradient-to-br from-dark via-dark-surface to-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-4xl sm:text-5xl font-bold text-white font-[family-name:var(--font-heading)] mb-4">
            Liên Hệ <span className="gradient-text">Với Chúng Tôi</span>
          </Motion.h1>
          <Motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-white/90 max-w-lg mx-auto">
            Chúng tôi luôn sẵn sàng lắng nghe và hỗ trợ bạn
          </Motion.p>
        </div>
      </section>

      <section className="py-16 bg-gray-50 dark:bg-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Contact cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
            {contactInfo.map((info, i) => (
              <Motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 'some' }} transition={{ delay: i * 0.1 }} className="bg-white dark:bg-dark-surface p-5 rounded-2xl border border-gray-300 dark:border-slate-700 hover:shadow-card-hover transition-all hover:-translate-y-1 duration-300">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 ${info.color}`}>
                  <info.icon size={22} aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">{info.label}</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{info.value}</p>
              </Motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Form */}
            <Motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 'some' }} className="bg-white dark:bg-dark-surface p-6 sm:p-8 rounded-2xl border border-gray-300 dark:border-slate-700">
              {submitted ? (
                <div className="text-center py-12" role="status" aria-live="polite">
                  <CheckCircle2 size={48} className="text-success mx-auto mb-4" aria-hidden="true" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Đã gửi thành công!</h2>
                  <p className="text-gray-700 dark:text-gray-200">Chúng tôi sẽ phản hồi sớm nhất có thể.</p>
                </div>
              ) : (
                <>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white font-[family-name:var(--font-heading)] mb-6">Gửi tin nhắn</h2>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="contact-name" className="block text-sm font-medium text-gray-900 dark:text-white mb-1.5">Họ tên</label>
                        <input id="contact-name" name="name" type="text" autoComplete="name" value={form.name} onChange={handleChange} required placeholder="Nguyễn Văn A" className="w-full px-4 py-3 bg-gray-50 dark:bg-dark-card border border-gray-300 dark:border-slate-600 rounded-xl text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark focus:border-primary-dark transition-all" />
                      </div>
                      <div>
                        <label htmlFor="contact-email" className="block text-sm font-medium text-gray-900 dark:text-white mb-1.5">Email</label>
                        <input id="contact-email" name="email" type="email" inputMode="email" autoComplete="email" value={form.email} onChange={handleChange} required placeholder="your@email.com" className="w-full px-4 py-3 bg-gray-50 dark:bg-dark-card border border-gray-300 dark:border-slate-600 rounded-xl text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark focus:border-primary-dark transition-all" />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="contact-subject" className="block text-sm font-medium text-gray-900 dark:text-white mb-1.5">Chủ đề</label>
                      <input id="contact-subject" name="subject" type="text" value={form.subject} onChange={handleChange} required placeholder="Chủ đề tin nhắn" className="w-full px-4 py-3 bg-gray-50 dark:bg-dark-card border border-gray-300 dark:border-slate-600 rounded-xl text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark focus:border-primary-dark transition-all" />
                    </div>
                    <div>
                      <label htmlFor="contact-message" className="block text-sm font-medium text-gray-900 dark:text-white mb-1.5">Nội dung</label>
                      <textarea id="contact-message" name="message" value={form.message} onChange={handleChange} required rows={4} placeholder="Nhập nội dung..." className="w-full px-4 py-3 bg-gray-50 dark:bg-dark-card border border-gray-300 dark:border-slate-600 rounded-xl text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark focus:border-primary-dark transition-all resize-none" />
                    </div>
                    <button type="submit" className="w-full py-4 bg-primary-dark hover:bg-primary text-white font-semibold rounded-full transition-all hover:shadow-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark flex items-center justify-center gap-2">
                      <Send size={18} aria-hidden="true" /> Gửi tin nhắn
                    </button>
                  </form>
                </>
              )}
            </Motion.div>

            {/* Map */}
            <Motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 'some' }} className="bg-white dark:bg-dark-surface rounded-2xl border border-gray-300 dark:border-slate-700 flex flex-col min-h-[420px] shadow-card">
              <div className="px-5 py-4 border-b border-gray-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-700 dark:bg-primary/20 dark:text-primary-light flex items-center justify-center shrink-0">
                    <MapPin size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">Google Maps</h2>
                    <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-200">{RESTAURANT_ADDRESS}</p>
                  </div>
                </div>
                <a
                  href={GOOGLE_MAPS_EXTERNAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-orange-700 dark:text-primary-light bg-orange-50 hover:bg-orange-100 dark:bg-dark-card dark:hover:bg-slate-700 border border-orange-200 dark:border-slate-600 rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
                >
                  Mở bản đồ
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
              <div className="flex-1 w-full bg-gray-100 dark:bg-dark-card rounded-b-2xl">
                <iframe
                  title={`Bản đồ Google Maps vị trí FoodHub tại ${RESTAURANT_ADDRESS}`}
                  src={GOOGLE_MAPS_EMBED_URL}
                  className="w-full h-full min-h-[340px] sm:min-h-[380px] border-0 rounded-b-2xl block"
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </Motion.div>
          </div>
        </div>
      </section>
    </PageWrapper>
  );
};

export default Contact;
