import React from 'react';
import { motion as Motion } from 'framer-motion';
import { MapPin, Phone, Mail, Clock, ExternalLink, type LucideIcon } from 'lucide-react';
import PageWrapper from '../../layouts/PageWrapper';

const RESTAURANT_ADDRESS = '123 Nguyễn Huệ, Quận 1, TP.HCM';
const GOOGLE_MAPS_EMBED_URL = `https://maps.google.com/maps?q=${encodeURIComponent(RESTAURANT_ADDRESS)}&hl=vi&z=16&output=embed`;
const GOOGLE_MAPS_EXTERNAL_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(RESTAURANT_ADDRESS)}`;

interface ContactInfoItem {
  icon: LucideIcon;
  label: string;
  value: string;
  color: string;
}

const CONTACT_INFO: ContactInfoItem[] = [
  { icon: MapPin, label: 'Địa chỉ', value: RESTAURANT_ADDRESS, color: 'bg-orange-100 text-orange-700 dark:bg-primary/20 dark:text-primary-light' },
  { icon: Phone, label: 'Điện thoại', value: '0359 537 981', color: 'bg-blue-100 text-blue-800 dark:bg-secondary/25 dark:text-sky-300' },
  { icon: Mail, label: 'Email', value: 'datt32285@gmail.com', color: 'bg-amber-100 text-amber-800 dark:bg-accent/20 dark:text-accent' },
  { icon: Clock, label: 'Giờ mở cửa', value: 'T2-T6: 10:00-22:00 | T7-CN: 09:00-23:00', color: 'bg-emerald-100 text-emerald-800 dark:bg-success/20 dark:text-emerald-300' },
];

const Contact: React.FC = () => {
  return (
    <PageWrapper>
      <section className="relative pt-28 pb-16 bg-gradient-to-br from-dark via-dark-surface to-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl sm:text-5xl font-bold text-white font-[family-name:var(--font-heading)] mb-4"
          >
            Liên Hệ <span className="gradient-text">Với Chúng Tôi</span>
          </Motion.h1>
          <Motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-white/90 max-w-lg mx-auto"
          >
            Chúng tôi luôn sẵn sàng lắng nghe và hỗ trợ bạn
          </Motion.p>
        </div>
      </section>

      <section className="py-16 bg-gray-50 dark:bg-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
            {CONTACT_INFO.map((info, i) => (
              <Motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ delay: i * 0.1 }}
                className="bg-white dark:bg-dark-surface p-5 rounded-2xl border border-gray-300 dark:border-slate-700 hover:shadow-card-hover transition-all hover:-translate-y-1 duration-300"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 ${info.color}`}>
                  <info.icon size={22} aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">{info.label}</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{info.value}</p>
              </Motion.div>
            ))}
          </div>

          <Motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            className="bg-white dark:bg-dark-surface rounded-2xl border border-gray-300 dark:border-slate-700 flex flex-col min-h-[440px] sm:min-h-[500px] shadow-card"
          >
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
                className="w-full h-full min-h-[380px] sm:min-h-[440px] border-0 rounded-b-2xl block"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </Motion.div>
        </div>
      </section>
    </PageWrapper>
  );
};

export default Contact;
