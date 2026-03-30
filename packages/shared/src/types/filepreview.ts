/**
 * File preview types for code editor/viewer (multi-tab support)
 */

export interface FilePreviewTab {
  id: string;
  file: FilePreviewFile;
  isDirty?: boolean;
}

export interface FilePreviewState {
  isOpen: boolean;
  tabs: FilePreviewTab[];
  activeTabId: string | null;
}

export interface FilePreviewFile {
  id: string;
  name: string;
  path: string;
  content: string;
  language: string;
  size: number;
  modifiedAt: number;
}

export type SupportedLanguage =
  | 'javascript'
  | 'typescript'
  | 'vue'
  | 'html'
  | 'css'
  | 'scss'
  | 'json'
  | 'markdown'
  | 'python'
  | 'rust'
  | 'go'
  | 'java'
  | 'cpp'
  | 'c'
  | 'sql'
  | 'yaml'
  | 'toml'
  | 'dockerfile'
  | 'bash'
  | 'plaintext';

export function getLanguageFromFilename(filename: string): SupportedLanguage {
  const ext = filename.split('.').pop()?.toLowerCase() || '';

  const languageMap: Record<string, SupportedLanguage> = {
    'js': 'javascript',
    'mjs': 'javascript',
    'cjs': 'javascript',
    'ts': 'typescript',
    'tsx': 'typescript',
    'jsx': 'javascript',
    'vue': 'vue',
    'html': 'html',
    'htm': 'html',
    'css': 'css',
    'scss': 'scss',
    'sass': 'scss',
    'less': 'css',
    'json': 'json',
    'md': 'markdown',
    'mdx': 'markdown',
    'py': 'python',
    'rs': 'rust',
    'go': 'go',
    'java': 'java',
    'cpp': 'cpp',
    'cc': 'cpp',
    'cxx': 'cpp',
    'c': 'c',
    'h': 'c',
    'hpp': 'cpp',
    'sql': 'sql',
    'yml': 'yaml',
    'yaml': 'yaml',
    'toml': 'toml',
    'dockerfile': 'dockerfile',
    'sh': 'bash',
    'bash': 'bash',
    'zsh': 'bash',
    'txt': 'plaintext',
  };

  return languageMap[ext] || 'plaintext';
}

export function getLanguageLabel(language: SupportedLanguage): string {
  const labels: Record<SupportedLanguage, string> = {
    'javascript': 'JavaScript',
    'typescript': 'TypeScript',
    'vue': 'Vue',
    'html': 'HTML',
    'css': 'CSS',
    'scss': 'SCSS',
    'json': 'JSON',
    'markdown': 'Markdown',
    'python': 'Python',
    'rust': 'Rust',
    'go': 'Go',
    'java': 'Java',
    'cpp': 'C++',
    'c': 'C',
    'sql': 'SQL',
    'yaml': 'YAML',
    'toml': 'TOML',
    'dockerfile': 'Dockerfile',
    'bash': 'Shell',
    'plaintext': 'Plain Text',
  };

  return labels[language] || 'Unknown';
}
