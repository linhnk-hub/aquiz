import React, { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('UI Render Error:', error, errorInfo);
  }

  private handleReload = () => {
    try {
      localStorage.removeItem('aquiz_questions');
      localStorage.removeItem('aquiz_exams');
      localStorage.removeItem('aquiz_attempts');
      localStorage.removeItem('aquiz_mock_configs');
    } catch {
      // Ignore storage access errors in restricted browsers
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-lg border border-red-100 max-w-md w-full p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-50 text-[#b22222] font-black text-xl flex items-center justify-center mx-auto">
              !
            </div>
            <h2 className="text-lg font-black text-gray-900">Không thể hiển thị nội dung</h2>
            <p className="text-xs text-gray-600 leading-relaxed">
              Trình duyệt vừa gặp sự cố khi tải dữ liệu. Vui lòng tải lại trang để tiếp tục.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-md transition-colors"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
