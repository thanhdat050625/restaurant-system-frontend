import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Image as ImageIcon,
  Lock,
  Mail,
  Phone,
  RotateCcw,
  Save,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../components/ui/Modal';
import { useAuth } from '../../features/auth/AuthContext';
import { AuthUser } from '../../features/auth/types/auth.type';
import { Gender, UpdateUserProfileRequest } from '../../features/user/types/user-profile.type';
import {
  buildFallbackAvatar,
  extractApiErrorMessage,
  getDisplayName,
  getRawUserAvatar,
  isValidHttpUrl,
} from './profileUtils';

interface ProfileEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUser | null;
}

type EditableField = 'fullName' | 'phone' | 'avatar';
type GenderSelection = Gender | '';

interface FormErrors {
  fullName?: string;
  phone?: string;
  avatar?: string;
}

const PHONE_REGEX = /^[0-9]{10,11}$/;

const GENDER_OPTIONS: Array<{ value: Gender; label: string }> = [
  { value: 'MALE', label: 'Nam' },
  { value: 'FEMALE', label: 'Nữ' },
  { value: 'OTHER', label: 'Khác' },
];

function validateField(
  field: EditableField,
  values: { fullName: string; phone: string; avatar: string },
): string | undefined {
  if (field === 'fullName') {
    const trimmed = values.fullName.trim();
    if (trimmed.length === 0) {
      return 'Vui lòng nhập họ và tên của bạn.';
    }
    if (trimmed.length < 2 || trimmed.length > 100) {
      return 'Họ và tên phải có từ 2 đến 100 ký tự.';
    }
    return undefined;
  }

  if (field === 'phone') {
    const normalized = values.phone.replace(/[\s.-]/g, '');
    if (normalized.length > 0 && !PHONE_REGEX.test(normalized)) {
      return 'Số điện thoại phải gồm 10–11 chữ số (ví dụ: 0901234567).';
    }
    return undefined;
  }

  const trimmedAvatar = values.avatar.trim();
  if (trimmedAvatar.length > 0 && !isValidHttpUrl(trimmedAvatar)) {
    return 'URL ảnh đại diện phải bắt đầu bằng http:// hoặc https://.';
  }
  return undefined;
}

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({
  isOpen,
  onClose,
  user,
}) => {
  const { updateUserProfile } = useAuth();

  const headingId = useId();
  const fullNameId = useId();
  const fullNameErrorId = useId();
  const emailId = useId();
  const phoneId = useId();
  const phoneHintId = useId();
  const phoneErrorId = useId();
  const avatarId = useId();
  const avatarHintId = useId();
  const avatarErrorId = useId();

  const fullNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const announceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<GenderSelection>('');
  const [avatar, setAvatar] = useState('');

  const [touched, setTouched] = useState<Record<EditableField, boolean>>({
    fullName: false,
    phone: false,
    avatar: false,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [previewBroken, setPreviewBroken] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const initialGender: GenderSelection =
      user?.gender === 'MALE' || user?.gender === 'FEMALE' || user?.gender === 'OTHER'
        ? user.gender
        : '';

    setFullName(user?.fullName ? user.fullName : '');
    setPhone(user?.phone ? user.phone : '');
    setGender(initialGender);
    setAvatar(getRawUserAvatar(user));
    setTouched({ fullName: false, phone: false, avatar: false });
    setErrors({});
    setLiveAnnouncement('');
    setSubmitError('');
    setPreviewBroken(false);
  }, [isOpen, user]);

  useEffect(() => {
    return () => {
      if (announceTimerRef.current) {
        clearTimeout(announceTimerRef.current);
      }
    };
  }, []);

  const announceFieldError = (fieldLabel: string, message: string | undefined) => {
    if (announceTimerRef.current) {
      clearTimeout(announceTimerRef.current);
    }
    if (!message) {
      setLiveAnnouncement('');
      return;
    }
    setLiveAnnouncement('');
    // Trì hoãn nhẹ để trình đọc màn hình không nói đè lên trường nhận focus kế tiếp
    announceTimerRef.current = setTimeout(() => {
      setLiveAnnouncement(`${fieldLabel}: ${message}`);
    }, 350);
  };

  const handleFieldChange = (field: EditableField, nextValue: string) => {
    const nextValues = {
      fullName: field === 'fullName' ? nextValue : fullName,
      phone: field === 'phone' ? nextValue : phone,
      avatar: field === 'avatar' ? nextValue : avatar,
    };

    if (field === 'fullName') setFullName(nextValue);
    if (field === 'phone') setPhone(nextValue);
    if (field === 'avatar') {
      setAvatar(nextValue);
      setPreviewBroken(false);
    }

    if (submitError) setSubmitError('');

    if (touched[field]) {
      const nextErr = validateField(field, nextValues);
      setErrors((prev) => ({ ...prev, [field]: nextErr }));
      if (!nextErr) setLiveAnnouncement('');
    }
  };

  const handleFieldBlur = (field: EditableField, label: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErr = validateField(field, { fullName, phone, avatar });
    setErrors((prev) => ({ ...prev, [field]: nextErr }));
    announceFieldError(label, nextErr);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSaving) return;

    const currentValues = { fullName, phone, avatar };
    const nextErrors: FormErrors = {
      fullName: validateField('fullName', currentValues),
      phone: validateField('phone', currentValues),
      avatar: validateField('avatar', currentValues),
    };

    setTouched({ fullName: true, phone: true, avatar: true });
    setErrors(nextErrors);

    if (nextErrors.fullName) {
      fullNameRef.current?.focus();
      return;
    }
    if (nextErrors.phone) {
      phoneRef.current?.focus();
      return;
    }
    if (nextErrors.avatar) {
      avatarRef.current?.focus();
      return;
    }

    const trimmedName = fullName.trim();
    const normalizedPhone = phone.replace(/[\s.-]/g, '');
    const trimmedAvatar = avatar.trim();
    const previousAvatar = getRawUserAvatar(user);

    const payload: UpdateUserProfileRequest = {
      fullName: trimmedName,
    };

    if (normalizedPhone.length > 0) {
      payload.phone = normalizedPhone;
    } else if (user?.phone && user.phone.trim().length > 0) {
      payload.phone = '';
    }

    if (trimmedAvatar.length > 0) {
      payload.avatar = trimmedAvatar;
    } else if (previousAvatar.length > 0) {
      payload.avatar = '';
    }

    if (gender === 'MALE' || gender === 'FEMALE' || gender === 'OTHER') {
      payload.gender = gender;
    }

    setIsSaving(true);
    setSubmitError('');

    try {
      const res = await updateUserProfile(payload);
      if (res?.success) {
        toast.success('Cập nhật thông tin cá nhân thành công!');
        onClose();
      } else {
        const msg = res?.message ? res.message : 'Không thể cập nhật thông tin cá nhân.';
        setSubmitError(msg);
        toast.error(msg);
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, 'Không thể lưu thông tin cá nhân. Vui lòng thử lại.');
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const trimmedAvatar = avatar.trim();
  const canPreviewCustom = trimmedAvatar.length > 0 && isValidHttpUrl(trimmedAvatar) && !previewBroken;
  const fallbackAvatar = buildFallbackAvatar(
    fullName.trim().length > 0 ? fullName.trim() : getDisplayName(user),
  );
  const previewSrc = canPreviewCustom ? trimmedAvatar : fallbackAvatar;

  const fullNameInvalid = Boolean(touched.fullName && errors.fullName);
  const phoneInvalid = Boolean(touched.phone && errors.phone);
  const avatarInvalid = Boolean(touched.avatar && errors.avatar);

  const inputBaseClass =
    'w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border text-base sm:text-sm bg-light dark:bg-dark text-text-primary dark:text-white placeholder:text-text-light focus:outline-none focus:ring-2 transition-colors';

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSaving) onClose();
      }}
      title="Chỉnh sửa thông tin cá nhân"
      subtitle="Cập nhật thông tin hiển thị và liên hệ trên FoodHub"
      size="md"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby={headingId}
        className="space-y-5"
      >
        <h4 id={headingId} className="sr-only">
          Biểu mẫu chỉnh sửa thông tin cá nhân
        </h4>

        <div aria-live="polite" className="sr-only">
          {liveAnnouncement}
        </div>

        {/* Xem trước ảnh đại diện */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-light dark:bg-dark-card border border-light-border dark:border-dark-border">
          <div className="relative w-16 h-16 rounded-2xl overflow-hidden ring-2 ring-primary/30 shrink-0 bg-white dark:bg-dark-surface">
            <img
              src={previewSrc}
              alt={fullName.trim().length > 0 ? fullName.trim() : getDisplayName(user)}
              onError={() => setPreviewBroken(true)}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-text-primary dark:text-white truncate">
              {fullName.trim().length > 0 ? fullName.trim() : getDisplayName(user)}
            </p>
            <p className="text-xs text-text-secondary dark:text-text-light truncate mt-0.5">
              {user?.email}
            </p>
            {previewBroken && trimmedAvatar.length > 0 && isValidHttpUrl(trimmedAvatar) && (
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                Không tải được ảnh xem trước từ liên kết này.
              </p>
            )}
          </div>
          {trimmedAvatar.length > 0 && (
            <button
              type="button"
              onClick={() => handleFieldChange('avatar', '')}
              disabled={isSaving}
              className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-text-secondary dark:text-gray-300 bg-white dark:bg-dark-surface border border-light-border dark:border-dark-border hover:text-error hover:border-error/40 transition-colors disabled:opacity-50"
            >
              <RotateCcw size={13} />
              Dùng ảnh mặc định
            </button>
          )}
        </div>

        {/* Họ và tên */}
        <div>
          <label
            htmlFor={fullNameId}
            className="block text-sm font-semibold text-text-primary dark:text-gray-200 mb-1.5"
          >
            Họ và tên <span className="text-error" aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <User
              size={17}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-light"
            />
            <input
              ref={fullNameRef}
              id={fullNameId}
              name="fullName"
              type="text"
              required
              maxLength={100}
              autoComplete="name"
              enterKeyHint="next"
              disabled={isSaving}
              value={fullName}
              onChange={(e) => handleFieldChange('fullName', e.target.value)}
              onBlur={() => handleFieldBlur('fullName', 'Họ và tên')}
              placeholder="Ví dụ: Nguyễn Văn An"
              aria-invalid={fullNameInvalid ? 'true' : 'false'}
              aria-describedby={fullNameInvalid ? fullNameErrorId : undefined}
              className={`${inputBaseClass} ${
                fullNameInvalid
                  ? 'border-error focus:border-error focus:ring-error/25'
                  : 'border-light-border dark:border-dark-border focus:border-primary focus:ring-primary/25'
              }`}
            />
          </div>
          {fullNameInvalid && (
            <p id={fullNameErrorId} className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error">
              <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
              <span>{errors.fullName}</span>
            </p>
          )}
        </div>

        {/* Email (chỉ đọc) */}
        <div>
          <label
            htmlFor={emailId}
            className="block text-sm font-semibold text-text-primary dark:text-gray-200 mb-1.5"
          >
            Email tài khoản
          </label>
          <div className="relative">
            <Mail
              size={17}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-light"
            />
            <input
              id={emailId}
              type="email"
              readOnly
              disabled
              value={user?.email ? user.email : ''}
              className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-xl border border-light-border dark:border-dark-border bg-light-card dark:bg-dark-card/70 text-base sm:text-sm text-text-secondary dark:text-gray-400 cursor-not-allowed"
            />
            <Lock
              size={15}
              aria-hidden="true"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-light"
            />
          </div>
          <p className="mt-1 text-xs text-text-secondary dark:text-text-light">
            Email định danh tài khoản không thể thay đổi.
          </p>
        </div>

        {/* Số điện thoại */}
        <div>
          <label
            htmlFor={phoneId}
            className="block text-sm font-semibold text-text-primary dark:text-gray-200 mb-0.5"
          >
            Số điện thoại
          </label>
          <p id={phoneHintId} className="text-xs text-text-secondary dark:text-text-light mb-1.5">
            Định dạng 10–11 chữ số (ví dụ: 0901234567)
          </p>
          <div className="relative">
            <Phone
              size={17}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-light"
            />
            <input
              ref={phoneRef}
              id={phoneId}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              enterKeyHint="next"
              disabled={isSaving}
              value={phone}
              onChange={(e) => handleFieldChange('phone', e.target.value)}
              onBlur={() => handleFieldBlur('phone', 'Số điện thoại')}
              placeholder="0901234567"
              aria-invalid={phoneInvalid ? 'true' : 'false'}
              aria-describedby={phoneInvalid ? `${phoneHintId} ${phoneErrorId}` : phoneHintId}
              className={`${inputBaseClass} ${
                phoneInvalid
                  ? 'border-error focus:border-error focus:ring-error/25'
                  : 'border-light-border dark:border-dark-border focus:border-primary focus:ring-primary/25'
              }`}
            />
          </div>
          {phoneInvalid && (
            <p id={phoneErrorId} className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error">
              <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
              <span>{errors.phone}</span>
            </p>
          )}
        </div>

        {/* Giới tính */}
        <fieldset disabled={isSaving}>
          <legend className="block text-sm font-semibold text-text-primary dark:text-gray-200 mb-2">
            Giới tính
          </legend>
          <div className="grid grid-cols-3 gap-2.5">
            {GENDER_OPTIONS.map((option) => {
              const checked = gender === option.value;
              return (
                <label
                  key={option.value}
                  className={`relative flex items-center justify-center gap-2 min-h-[44px] px-3 py-2.5 rounded-xl border text-sm font-medium cursor-pointer transition-all select-none ${
                    checked
                      ? 'bg-primary/10 border-primary text-primary dark:bg-primary/20 dark:text-primary-light'
                      : 'bg-light dark:bg-dark border-light-border dark:border-dark-border text-text-primary dark:text-gray-200 hover:border-primary/40'
                  } has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-primary/40`}
                >
                  <input
                    type="radio"
                    name="gender"
                    value={option.value}
                    checked={checked}
                    onChange={() => setGender(option.value)}
                    className="sr-only"
                  />
                  {checked && <Check size={15} aria-hidden="true" className="shrink-0" />}
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* URL Ảnh đại diện */}
        <div>
          <label
            htmlFor={avatarId}
            className="block text-sm font-semibold text-text-primary dark:text-gray-200 mb-0.5"
          >
            Ảnh đại diện (URL)
          </label>
          <p id={avatarHintId} className="text-xs text-text-secondary dark:text-text-light mb-1.5">
            Dán đường dẫn ảnh công khai (http:// hoặc https://)
          </p>
          <div className="relative">
            <ImageIcon
              size={17}
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-light"
            />
            <input
              ref={avatarRef}
              id={avatarId}
              name="avatar"
              type="url"
              autoComplete="photo"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              disabled={isSaving}
              value={avatar}
              onChange={(e) => handleFieldChange('avatar', e.target.value)}
              onBlur={() => handleFieldBlur('avatar', 'Ảnh đại diện')}
              placeholder="https://example.com/avatar.jpg"
              aria-invalid={avatarInvalid ? 'true' : 'false'}
              aria-describedby={avatarInvalid ? `${avatarHintId} ${avatarErrorId}` : avatarHintId}
              className={`${inputBaseClass} ${
                avatarInvalid
                  ? 'border-error focus:border-error focus:ring-error/25'
                  : 'border-light-border dark:border-dark-border focus:border-primary focus:ring-primary/25'
              }`}
            />
          </div>
          {avatarInvalid && (
            <p id={avatarErrorId} className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-error">
              <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
              <span>{errors.avatar}</span>
            </p>
          )}
        </div>

        {/* Lỗi từ máy chủ */}
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs sm:text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle size={16} aria-hidden="true" className="shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Hành động */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-4 border-t border-light-border dark:border-dark-border">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-light-border dark:border-dark-border bg-white dark:bg-dark-card text-sm font-semibold text-text-primary dark:text-gray-200 hover:bg-light-card dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-70"
          >
            {isSaving ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Save size={16} aria-hidden="true" />
                <span>Lưu thay đổi</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
