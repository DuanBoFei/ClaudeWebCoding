import { useAppStore } from '../stores/appStore';

export default function ConnectionStatus() {
  const { wsState } = useAppStore();

  // Only show when not connected
  if (wsState.connected && !wsState.error) return null;

  return (
    <div className="fixed bottom-4 right-4 flex items-center gap-2 px-3 py-2 rounded-full bg-elevated border border-default shadow-lg">
      <div
        className={`w-2 h-2 rounded-full ${
          wsState.reconnecting
            ? 'bg-warning animate-pulse'
            : wsState.error
            ? 'bg-error'
            : 'bg-success'
        }`}
      />
      <span className="text-xs text-secondary">
        {wsState.reconnecting
          ? 'Reconnecting...'
          : wsState.error
          ? 'Disconnected'
          : 'Connected'}
      </span>
    </div>
  );
}
