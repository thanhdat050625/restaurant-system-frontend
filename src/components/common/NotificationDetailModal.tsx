import React from 'react';
import { ArrowRight, Calendar } from 'lucide-react';
import Modal from '../ui/Modal';
import {
  formatCurrencyVnd,
  formatNotificationCategoryLabel,
  formatNotificationDateTime,
  getNotificationVisual,
} from '../../features/notifications/notificationVisuals';
import {
  INotification,
  INotificationData,
} from '../../types/notification.type';

interface NotificationDetailModalProps {
  notification: INotification | null;
  actionLabel?: string;
  onNavigateAction?: () => void;
  onClose: () => void;
}

interface DetailField {
  label: string;
  value: string;
}

function formatViDateIfIso(value: string): string {
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function pushTextField(fields: DetailField[], label: string, value: string | null | undefined, prefix = ''): void {
  if (value) {
    fields.push({ label, value: `${prefix}${value}` });
  }
}

function pushDateField(
  fields: DetailField[],
  date: string | undefined,
  time: string | undefined,
  withTimeLabel: string,
  dateOnlyLabel: string,
): void {
  if (!date) return;
  if (time) {
    fields.push({ label: withTimeLabel, value: `${time} • ${formatViDateIfIso(date)}` });
    return;
  }
  fields.push({ label: dateOnlyLabel, value: formatViDateIfIso(date) });
}

function buildOrderIdentityFields(data: INotificationData): DetailField[] {
  const fields: DetailField[] = [];

  pushTextField(fields, 'Mã đặt bàn', data.reservationCode, '#');
  pushTextField(fields, 'Mã đơn mang về', data.orderCode, '#');
  pushTextField(fields, 'Mã hóa đơn', data.invoiceCode, '#');

  if (!data.reservationCode && !data.orderCode && data.targetCode) {
    fields.push({
      label: data.targetType === 'PICKUP' ? 'Mã đơn mang về' : 'Mã đặt bàn',
      value: `#${data.targetCode}`,
    });
  }

  pushTextField(fields, 'Chi nhánh', data.branchName);
  if (data.tableName) {
    fields.push({ label: 'Bàn', value: data.tableName });
  } else if (data.tableNumber) {
    fields.push({ label: 'Bàn', value: `Bàn ${data.tableNumber}` });
  }
  pushTextField(fields, 'Khách hàng', data.customerName);
  pushTextField(fields, 'Số điện thoại', data.customerPhone);
  if (typeof data.guestCount === 'number') {
    fields.push({ label: 'Số lượng khách', value: `${data.guestCount} người` });
  }

  return fields;
}

function buildScheduleAndPaymentFields(data: INotificationData): DetailField[] {
  const fields: DetailField[] = [];

  pushDateField(fields, data.reservationDate, data.reservationTime, 'Lịch đặt bàn', 'Ngày đặt bàn');
  pushDateField(fields, data.pickupDate, data.pickupTime, 'Thời gian nhận món', 'Ngày nhận món');

  if (typeof data.batchNumber === 'number') {
    fields.push({ label: 'Đợt gọi món', value: `Đợt #${data.batchNumber}` });
  }
  pushTextField(fields, 'Món ăn', data.itemName);
  if (typeof data.itemCount === 'number') {
    fields.push({ label: 'Số món', value: `${data.itemCount} món` });
  }
  if (typeof data.minutesDirty === 'number') {
    fields.push({ label: 'Chưa dọn bàn', value: `${data.minutesDirty} phút` });
  }
  if (typeof data.finalAmount === 'number') {
    fields.push({ label: 'Tổng tiền', value: formatCurrencyVnd(data.finalAmount) });
  } else if (typeof data.amount === 'number') {
    fields.push({ label: 'Số tiền', value: formatCurrencyVnd(data.amount) });
  }

  return fields;
}

function buildMetadataFields(data: INotificationData): DetailField[] {
  const fields: DetailField[] = [];

  pushTextField(fields, 'Mã giao dịch', data.transactionCode);
  pushTextField(fields, 'Họ tên', data.fullName);
  pushTextField(fields, 'Vai trò', data.role);
  pushTextField(fields, 'Thiết bị', data.deviceSummary);
  pushTextField(fields, 'Địa chỉ IP', data.maskedIp);
  pushTextField(fields, 'Thời điểm ghi nhận', data.timeStr);

  if (data.date && !data.reservationDate && !data.pickupDate) {
    fields.push({ label: 'Ngày', value: formatViDateIfIso(data.date) });
  }

  pushTextField(fields, 'Trạng thái', data.status);
  pushTextField(fields, 'Lý do / Ghi chú', data.reason);

  return fields;
}

function buildDetailFields(data: INotificationData | null | undefined): DetailField[] {
  if (!data) return [];
  return [
    ...buildOrderIdentityFields(data),
    ...buildScheduleAndPaymentFields(data),
    ...buildMetadataFields(data),
  ];
}

export const NotificationDetailModal: React.FC<
  NotificationDetailModalProps
> = ({ notification, actionLabel, onNavigateAction, onClose }) => {
  if (!notification) {
    return (
      <Modal isOpen={false} onClose={onClose}>
        {null}
      </Modal>
    );
  }

  const visual = getNotificationVisual(notification.type);
  const Icon = visual.icon;
  const formattedTime = formatNotificationDateTime(notification.createdAt);
  const detailFields = buildDetailFields(notification.data);

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Chi tiết thông báo"
      subtitle={formatNotificationCategoryLabel(notification.category)}
      size="md"
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3.5">
          <div className={`p-3 rounded-2xl shrink-0 ${visual.iconClass}`}>
            <Icon size={22} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${visual.badgeClass}`}
              >
                {visual.badgeText}
              </span>
              {formattedTime && (
                <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Calendar size={12} />
                  <span>{formattedTime}</span>
                </span>
              )}
            </div>

            <h4 className="text-base font-bold text-gray-900 dark:text-white leading-snug break-words">
              {notification.title}
            </h4>
          </div>
        </div>

        <div className="rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200/80 dark:border-slate-700 p-4">
          <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed whitespace-pre-line break-words">
            {notification.body}
          </p>
        </div>

        {detailFields.length > 0 && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-gray-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-900/50">
            {detailFields.map((field) => (
              <div key={`${field.label}-${field.value}`} className="min-w-0">
                <dt className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {field.label}
                </dt>
                <dd className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5 break-words">
                  {field.value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-gray-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Đóng
          </button>

          {actionLabel && onNavigateAction && (
            <button
              type="button"
              onClick={onNavigateAction}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-white bg-primary hover:bg-primary-dark shadow-xs transition-colors cursor-pointer"
            >
              <span>{actionLabel}</span>
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default NotificationDetailModal;
