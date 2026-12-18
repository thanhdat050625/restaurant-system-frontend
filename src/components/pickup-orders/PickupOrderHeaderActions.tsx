import React from 'react';
import { Camera, QrCode, RefreshCw } from 'lucide-react';

interface PickupOrderHeaderActionsProps {
  verifyCodeInput: string;
  isVerifying: boolean;
  loading: boolean;
  onVerifyCodeChange: (value: string) => void;
  onVerifySubmit: () => void;
  onOpenScanner: () => void;
  onRefresh: () => void;
}

const PickupOrderHeaderActions: React.FC<PickupOrderHeaderActionsProps> = ({
  verifyCodeInput,
  isVerifying,
  loading,
  onVerifyCodeChange,
  onVerifySubmit,
  onOpenScanner,
  onRefresh,
}) => (
  <div className="flex items-center gap-2 flex-wrap">
    <button
      type="button"
      onClick={onOpenScanner}
      className="px-3.5 py-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 dark:border-primary/30 text-sm font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
      title="Bật Camera để quét mã QR trên điện thoại của khách hàng"
    >
      <Camera size={16} />
      <span>Quét QR Camera</span>
    </button>

    <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-1 shadow-sm">
      <QrCode size={16} className="text-primary ml-1.5" />
      <input
        type="text"
        placeholder="Nhập hoặc bắn mã (PU-...)"
        value={verifyCodeInput}
        onChange={(e) => onVerifyCodeChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onVerifySubmit()}
        className="text-sm px-2 py-1 bg-transparent text-gray-800 dark:text-gray-100 placeholder-gray-400 outline-none w-48"
      />
      <button
        type="button"
        onClick={onVerifySubmit}
        disabled={isVerifying}
        className="px-3 py-1 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
      >
        {isVerifying ? 'Đang kiểm tra...' : 'Đối chiếu'}
      </button>
    </div>

    <button
      type="button"
      onClick={onRefresh}
      disabled={loading}
      className="px-3.5 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 text-sm font-semibold text-gray-700 dark:text-gray-200 rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
    >
      <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
      <span>Làm mới</span>
    </button>
  </div>
);

export default PickupOrderHeaderActions;
