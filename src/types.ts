export type View = 'home' | 'form' | 'checklist' | 'records' | 'submitted' | 'admin';

export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface Category {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  items: ChecklistItem[];
}

export interface RecordEntry {
  id: string;
  title: string;
  date: string;
  completedCount: number;
  totalCount: number;
  icon: string;
  iconBg: string;
  time?: string;
  description?: string;
}

export interface Submission {
  id: string;
  categoryId: string;
  categoryTitle: string;
  inspectorName: string;
  date: string;
  timestamp: string;
  items: ChecklistItem[];
  completedCount: number;
  totalCount: number;
}
