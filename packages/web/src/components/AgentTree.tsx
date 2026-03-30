import type { AgentNode } from '@claude-web/shared';

interface Props {
  nodes: Map<string, AgentNode>;
  rootId: string | null;
}

export default function AgentTree({ nodes, rootId }: Props) {
  if (!rootId || nodes.size === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center py-12">
        <div className="text-3xl mb-3">🌳</div>
        <h3 className="text-sm font-medium text-secondary mb-1">Execution Tree</h3>
        <p className="text-xs text-tertiary">Agent calls will appear here</p>
      </div>
    );
  }

  const rootNode = nodes.get(rootId);
  if (!rootNode) return null;

  return (
    <div className="space-y-2">
      <div className="text-xs text-tertiary mb-3">
        {nodes.size} node{nodes.size !== 1 ? 's' : ''}
      </div>
      <TreeNode node={rootNode} nodes={nodes} depth={0} />
    </div>
  );
}

interface TreeNodeProps {
  node: AgentNode;
  nodes: Map<string, AgentNode>;
  depth: number;
}

function TreeNode({ node, nodes, depth }: TreeNodeProps) {
  const hasChildren = node.children.length > 0;
  const isRunning = node.status === 'running';
  const duration = node.endTime && node.startTime
    ? node.endTime - node.startTime
    : null;

  return (
    <div style={{ marginLeft: depth > 0 ? 20 : 0 }}>
      <div
        className={`flex items-center gap-2 p-2 rounded-lg border ${
          isRunning
            ? 'border-accent-primary/50 bg-accent-primary/5'
            : 'border-default bg-elevated/30'
        }`}
      >
        {/* Status indicator */}
        <div
          className={`w-2 h-2 rounded-full ${
            node.status === 'completed'
              ? 'bg-success'
              : node.status === 'error'
              ? 'bg-error'
              : node.status === 'running'
              ? 'bg-accent-primary animate-pulse'
              : 'bg-tertiary'
          }`}
        />

        {/* Node name */}
        <span className="flex-1 text-sm text-primary truncate">{node.name}</span>

        {/* Duration */}
        {duration && (
          <span className="text-xs text-tertiary">
            {duration < 1000 ? `${duration}ms` : `${(duration / 1000).toFixed(1)}s`}
          </span>
        )}

        {/* Running spinner */}
        {isRunning && (
          <div className="w-3 h-3 border-2 border-accent-primary/30 border-t-accent-primary rounded-full animate-spin" />
        )}
      </div>

      {/* Children */}
      {hasChildren && (
        <div className="mt-1 space-y-1">
          {node.children.map((childId) => {
            const childNode = nodes.get(childId);
            if (!childNode) return null;
            return (
              <TreeNode
                key={childId}
                node={childNode}
                nodes={nodes}
                depth={depth + 1}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
