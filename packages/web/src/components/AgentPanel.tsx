import { useState } from 'react';
import { useAppStore } from '../stores/appStore';
import AgentTree from './AgentTree';
import Terminal from './Terminal';

const TABS = [
  { id: 'agent', label: 'Agent 管理', disabled: true },
  { id: 'tree', label: '执行树', disabled: false },
  { id: 'terminal', label: '终端', disabled: false },
  { id: 'tasks', label: '后台任务', disabled: true },
  { id: 'workflow', label: '工作流', disabled: true },
  { id: 'teams', label: 'Teams', disabled: true },
];

export default function AgentPanel() {
  const [activeTab, setActiveTab] = useState('tree');
  const { agent, chat } = useAppStore();

  // Generate PTY session ID based on current chat session
  const ptySessionId = chat.currentSessionId || `pty-${Date.now()}`;

  return (
    <div className="flex flex-col h-full">
      {/* Tabs */}
      <div className="flex border-b border-default overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => !tab.disabled && setActiveTab(tab.id)}
            disabled={tab.disabled}
            className={`flex-shrink-0 px-4 py-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-accent-primary text-primary'
                : 'border-transparent text-tertiary hover:text-secondary'
            } ${tab.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
          >
            {tab.label}
            {tab.disabled && (
              <span className="ml-1 text-[10px] text-tertiary">(soon)</span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'tree' && (
          <div className="h-full overflow-y-auto p-4">
            <AgentTree nodes={agent.nodes} rootId={agent.rootId} />
          </div>
        )}
        {activeTab === 'terminal' && <Terminal sessionId={ptySessionId} />}
        {activeTab === 'agent' && <PlaceholderTab title="Agent 管理" />}
        {activeTab === 'tasks' && <PlaceholderTab title="后台任务" />}
        {activeTab === 'workflow' && <PlaceholderTab title="工作流" />}
        {activeTab === 'teams' && <PlaceholderTab title="Teams" />}
      </div>
    </div>
  );
}

function PlaceholderTab({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center py-12">
      <div className="text-3xl mb-3">🚧</div>
      <h3 className="text-sm font-medium text-secondary mb-1">{title}</h3>
      <p className="text-xs text-tertiary">Coming soon</p>
    </div>
  );
}
