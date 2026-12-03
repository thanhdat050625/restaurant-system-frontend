import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  CheckCircle2,
  CircleDot,
  Clock,
  Edit3,
  Image as ImageIcon,
  KeyRound,
  Mail,
  Mars,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  Venus,
  LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import {
  formatProviderLabel,
  formatRoleLabel,
  getRawUserAvatar,
} from './profileUtils';
import { ProfileEditModal } from './ProfileEditModal';

interface InfoFieldProps {
  icon: LucideIcon;
  label: string;
  value?: React.ReactNode;
  mono?: boolean;
  hint?: string;
}

const GenderBadge: React.FC<{ gender?: string | null }> = ({ gender }) => {
  if (gender === 'MALE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
        <Mars size={13} aria-hidden="true" />
        Nam
      </span>
    );
  }
  if (gender === 'FEMALE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-pink-50 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300">
        <Venus size={13} aria-hidden="true" />
        Nữ
      </span>
    );
  }
  if (gender === 'OTHER') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-200">
        <CircleDot size={13} aria-hidden="true" />
        Khác
      </span>
    );
  }
  return null;
};

const InfoField: React.FC<InfoFieldProps> = ({
  icon: Icon,
  label,
  value,
  mono = false,
  hint,
}) => (
  <div className="flex items-start gap-3.5 py-3.5 border-b border-light-border dark:border-dark-border last:border-b-0">
    <div className="mt-0.5 w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
      <Icon size={17} aria-hidden="true" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-xs font-medium text-text-secondary dark:text-text-light uppercase tracking-wide mb-0.5">
        {label}
      </p>
      <div
        className={`text-sm font-semibold text-text-primary dark:text-white break-words ${
          mono ? 'font-mono' : ''
        }`}
      >
        {value ? (
          value
        ) : (
          <span className="text-text-light dark:text-gray-400 font-normal italic">
            Chưa cập nhật
          </span>
        )}
      </div>
      {hint && (
        <p className="text-xs text-text-secondary dark:text-text-light mt-0.5">
          {hint}
        </p>
      )}
    </div>
  </div>
);

export const ProfileInfoTab: React.FC = () => {
  const { user } = useAuth();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const hasPhone = Boolean(user?.phone && user.phone.trim().length > 0);
  const hasGender = Boolean(
    user?.gender === 'MALE' || user?.gender === 'FEMALE' || user?.gender === 'OTHER',
  );
  const hasCustomAvatar = getRawUserAvatar(user).length > 0;
  const isProfileIncomplete = !hasPhone || !hasGender;

  return (
    <motion.div
      key="info"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="space-y-6"
    >
      {/* Tiêu đề & nút chỉnh sửa */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-primary dark:text-white">
            Thông tin cá nhân
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary dark:text-text-light mt-0.5">
            Quản lý thông tin liên hệ và trạng thái tài khoản của bạn
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsEditModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-primary hover:bg-primary-dark text-white text-sm font-semibold shadow-sm transition-colors self-start sm:self-auto"
        >
          <Edit3 size={16} aria-hidden="true" />
          <span>Chỉnh sửa thông tin</span>
        </button>
      </div>

      {/* Gợi ý hoàn thiện hồ sơ khi thiếu SĐT hoặc giới tính */}
      {isProfileIncomplete && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles size={16} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                Hồ sơ chưa đầy đủ thông tin liên hệ
              </p>
              <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                Bổ sung số điện thoại và giới tính giúp đặt bàn và nhận món nhanh chóng hơn.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsEditModalOpen(true)}
            className="shrink-0 self-start sm:self-center px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
          >
            Cập nhật ngay
          </button>
        </div>
      )}

      {/* Hai thẻ thông tin có cấu trúc rõ ràng */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {/* Khối 1: Thông tin cá nhân & liên hệ */}
        <section className="rounded-2xl border border-light-border dark:border-dark-border bg-light/70 dark:bg-dark-card/60 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-text-primary dark:text-white">
              Hồ sơ & Liên hệ
            </h3>
            <span className="text-[11px] font-medium text-text-secondary dark:text-text-light">
              Có thể chỉnh sửa
            </span>
          </div>

          <div>
            <InfoField
              icon={User}
              label="Họ và tên"
              value={user?.fullName && user.fullName.trim().length > 0 ? user.fullName : null}
            />
            <InfoField
              icon={Phone}
              label="Số điện thoại"
              value={hasPhone ? user?.phone : null}
              mono
            />
            <InfoField
              icon={CircleDot}
              label="Giới tính"
              value={hasGender ? <GenderBadge gender={user?.gender} /> : null}
            />
            <InfoField
              icon={ImageIcon}
              label="Ảnh đại diện"
              value={
                hasCustomAvatar ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Đã thiết lập ảnh tùy chỉnh
                  </span>
                ) : (
                  <span className="text-text-secondary dark:text-gray-300 font-medium">
                    Đang dùng ảnh chữ cái mặc định
                  </span>
                )
              }
            />
          </div>
        </section>

        {/* Khối 2: Thông tin tài khoản */}
        <section className="rounded-2xl border border-light-border dark:border-dark-border bg-light/70 dark:bg-dark-card/60 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-text-primary dark:text-white">
              Tài khoản & Bảo mật
            </h3>
            {user?.isActive === false ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">
                <ShieldAlert size={12} aria-hidden="true" />
                Tạm khóa
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 size={12} aria-hidden="true" />
                Đang hoạt động
              </span>
            )}
          </div>

          <div>
            <InfoField
              icon={Mail}
              label="Email đăng nhập"
              value={user?.email}
              mono
            />
            <InfoField
              icon={ShieldCheck}
              label="Vai trò"
              value={
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light">
                  {formatRoleLabel(user?.role)}
                </span>
              }
            />
            <InfoField
              icon={KeyRound}
              label="Phương thức đăng nhập"
              value={formatProviderLabel(user?.provider)}
            />
            {user?.branch?.name && (
              <InfoField
                icon={Building2}
                label="Chi nhánh công tác"
                value={user.branch.name}
                hint={user.branch.address}
              />
            )}
            <InfoField
              icon={Clock}
              label="Thành viên từ"
              value={
                user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('vi-VN')
                  : null
              }
            />
          </div>
        </section>
      </div>

      <ProfileEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        user={user}
      />
    </motion.div>
  );
};
