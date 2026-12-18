import { AlertCircle, Home, RefreshCw } from 'lucide-react';

export function AppCrashFallback() {
  return (
    <main className="min-h-screen w-full bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white dark:bg-gray-900 border border-red-200 dark:border-red-900/60 rounded-2xl shadow-sm p-8 text-center flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/60 flex items-center justify-center">
          <AlertCircle size={26} className="text-red-500" />
        </div>
        <div className="space-y-2">
          <h1 className="text-lg font-bold">Đã xảy ra sự cố không mong muốn</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Ứng dụng gặp lỗi khi hiển thị trang này. Bạn có thể tải lại trang hoặc quay về trang chủ.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full pt-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            <RefreshCw size={15} />
            <span>Tải lại trang</span>
          </button>
          <a
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-200 text-sm font-semibold transition-colors"
          >
            <Home size={15} />
            <span>Về trang chủ</span>
          </a>
        </div>
      </div>
    </main>
  );
}

export default AppCrashFallback;
