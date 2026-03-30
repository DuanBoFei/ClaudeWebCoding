import { useEffect, useState, useCallback } from 'react';
import type { HILRequestWithStatus } from '@claude-web/shared';
import { RISK_LEVEL_COLORS, RISK_LEVEL_LABELS } from '@claude-web/shared';

interface Props {
  request: HILRequestWithStatus;
  onApprove: (id: string) => void;
  onReject: (id: string, reason?: string) => void;
}

export default function HILModal({ request, onApprove, onReject }: Props) {
  const [remainingSeconds, setRemainingSeconds] = useState(request.timeoutSeconds);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  const riskColor = RISK_LEVEL_COLORS[request.riskLevel] || RISK_LEVEL_COLORS.medium;
  const riskLabel = RISK_LEVEL_LABELS[request.riskLevel] || '未知';

  // Countdown timer
  useEffect(() => {
    if (request.status !== 'pending') return;

    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [request.status, request.timeoutSeconds]);

  // Auto-reject on timeout
  useEffect(() => {
    if (remainingSeconds === 0 && request.status === 'pending') {
      onReject(request.id, '超时自动拒绝');
    }
  }, [remainingSeconds, request.status, request.id, onReject]);

  const handleApprove = useCallback(() => {
    onApprove(request.id);
  }, [onApprove, request.id]);

  const handleReject = useCallback(() => {
    if (showRejectInput) {
      onReject(request.id, rejectReason || undefined);
    } else {
      setShowRejectInput(true);
    }
  }, [onReject, request.id, showRejectInput, rejectReason]);

  const handleCancelReject = useCallback(() => {
    setShowRejectInput(false);
    setRejectReason('');
  }, []);

  // Format remaining time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get icon based on type
  const getTypeIcon = () => {
    switch (request.type) {
      case 'command':
      case 'shell_command':
        return '⚡';
      case 'file_edit':
        return '📝';
      case 'file_delete':
        return '🗑️';
      case 'api_call':
        return '🌐';
      default:
        return '⚠️';
    }
  };

  // Get type label
  const getTypeLabel = () => {
    const labels: Record<string, string> = {
      command: '执行命令',
      shell_command: 'Shell 命令',
      file_edit: '编辑文件',
      file_delete: '删除文件',
      api_call: 'API 调用',
    };
    return labels[request.type] || '操作请求';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg mx-4 bg-panel border border-default rounded-2xl shadow-2xl overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-default">
          <div className="text-2xl">{getTypeIcon()}</div>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-primary">{request.title}</h2>
            <p className="text-sm text-secondary">{getTypeLabel()}</p>
          </div>
          <div
            className="px-2 py-1 rounded text-xs font-medium text-white"
            style={{ backgroundColor: riskColor }}
          >
            {riskLabel}
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-4">
          <p className="text-sm text-secondary mb-4">{request.description}</p>

          {/* Details code block */}
          <div className="bg-elevated rounded-lg border border-default overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-default bg-black/20">
              <span className="text-xs text-tertiary font-mono">Details</span>
              <button
                onClick={() => navigator.clipboard.writeText(request.details)}
                className="text-xs text-tertiary hover:text-secondary transition-colors"
              >
                复制
              </button>
            </div>
            <pre className="p-3 text-xs font-mono text-primary overflow-x-auto whitespace-pre-wrap break-all max-h-48 overflow-y-auto">
              {request.details}
            </pre>
          </div>

          {/* Reject reason input */}
          {showRejectInput && (
            <div className="mt-4 animate-fade-in">
              <label className="block text-sm text-secondary mb-2">拒绝原因（可选）</label>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="输入拒绝原因..."
                className="w-full bg-elevated border border-default rounded-lg px-3 py-2 text-sm text-primary placeholder:text-tertiary focus:outline-none focus:border-accent-primary/50"
                autoFocus
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-default bg-elevated/30">
          {/* Timer */}
          <div className={`text-sm font-mono ${remainingSeconds < 10 ? 'text-error' : 'text-tertiary'}`}>
            ⏱️ {formatTime(remainingSeconds)}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            {showRejectInput ? (
              <>
                <button
                  onClick={handleCancelReject}
                  className="px-4 py-2 text-sm text-secondary hover:text-primary transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleReject}
                  className="px-4 py-2 bg-error hover:bg-error/80 text-white text-sm font-medium rounded-lg transition-all active:scale-95"
                >
                  确认拒绝
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleReject}
                  className="px-4 py-2 border border-default hover:bg-elevated text-secondary hover:text-primary text-sm font-medium rounded-lg transition-all"
                >
                  拒绝
                </button>
                <button
                  onClick={handleApprove}
                  className="px-4 py-2 bg-accent-primary hover:brightness-110 text-white text-sm font-medium rounded-lg transition-all active:scale-95"
                >
                  确认执行
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
