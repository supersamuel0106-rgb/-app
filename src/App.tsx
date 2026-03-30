import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  UserCircle, 
  Monitor, 
  Box, 
  BarChart3, 
  Home as HomeIcon, 
  History, 
  Check, 
  CheckCircle2, 
  Cpu, 
  FlaskConical, 
  Layout as LayoutIcon,
  ChevronRight,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { View, Category, ChecklistItem as IChecklistItem, RecordEntry, Submission } from './types';

const IconMap: Record<string, any> = {
  Monitor,
  Box,
  BarChart3,
  Cpu,
  FlaskConical,
  LayoutIcon,
  CheckCircle2,
};

interface CategoryCardProps {
  key?: React.Key;
  category: Category;
  onClick: () => void;
}

interface ChecklistItemProps {
  key?: React.Key;
  item: IChecklistItem;
  onToggle: () => void;
}

interface RecordCardProps {
  key?: React.Key;
  record: RecordEntry;
}

const defaultCategories: Category[] = [
  {
    id: '3d-print',
    title: '3D 列印區域 (3D Print)',
    description: '檢查 3D 列印機的運作狀態、耗材剩餘量與周邊環境安全。',
    icon: 'Box',
    color: 'blue',
    items: [
      { id: '3dp-1', label: '確認列印機台周圍無雜物堆積', completed: false },
      { id: '3dp-2', label: '檢查線材（耗材）拉伸狀況是否正常', completed: false },
      { id: '3dp-3', label: '確認列印平台已清理乾淨', completed: false },
      { id: '3dp-4', label: '通風與抽風排氣設備運作正常', completed: false }
    ]
  },
  {
    id: 'work-area',
    title: '一般工作區',
    description: '檢查實驗桌、焊接區或個人工具區的安全與整潔。',
    icon: 'Monitor',
    color: 'indigo',
    items: [
      { id: 'wa-1', label: '桌面工具已歸位至固定位置', completed: false },
      { id: 'wa-2', label: '高溫設備（如電烙鐵）已拔除電源並放置於安全處', completed: false },
      { id: 'wa-3', label: '確認無未清理之有害液體、化學品或廢棄物', completed: false },
      { id: 'wa-4', label: '電源延長線未過載且無受損', completed: false }
    ]
  }
];

export default function App() {
  const [currentView, setCurrentView] = useState<View>('form');
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  
  // 表單所需狀態
  const [inspectorName, setInspectorName] = useState('');
  const [inspectionDate, setInspectionDate] = useState(new Date().toISOString().split('T')[0]);

  // 1. 初始化時拉取所有類別與檢查項目
  useEffect(() => {
    fetch('http://localhost:3001/api/categories')
      .then(res => res.json())
      .then(data => {
        if (data && data.length > 0) {
          setCategories(data);
        } else {
          setCategories(defaultCategories);
        }
      })
      .catch(err => {
        console.error('無法載入類別', err);
        setCategories(defaultCategories);
      });
  }, []);

  // 2. 切換至需要顯示提交紀錄的頁面時，拉取最新紀錄
  useEffect(() => {
    if (currentView === 'admin' || currentView === 'records') {
      fetch('http://localhost:3001/api/submissions')
        .then(res => res.json())
        .then(data => setSubmissions(data))
        .catch(err => console.error('無法載入提交紀錄', err));
    }
  }, [currentView]);

  const handleCategoryClick = (category: Category) => {
    setSelectedCategory(category);
    setCurrentView('checklist'); // Go directly to checklist now
  };

  const handleStartChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (inspectorName.trim()) {
      setCurrentView('home'); // Go to category selection after form
    }
  };

  const handleSubmitReport = async () => {
    if (!selectedCategory) return;

    const completedCount = selectedCategory.items.filter(i => i.completed).length;
    const totalCount = selectedCategory.items.length;

    const newSubmission: Submission = {
      id: Math.random().toString(36).substr(2, 9),
      categoryId: selectedCategory.id,
      categoryTitle: selectedCategory.title,
      inspectorName,
      date: inspectionDate,
      timestamp: new Date().toLocaleTimeString(),
      items: [...selectedCategory.items],
      completedCount,
      totalCount,
    };

    // 樂觀更新 locally
    setSubmissions(prev => [newSubmission, ...prev]);
    setCurrentView('submitted');

    // 實際送出至 API
    try {
      await fetch('http://localhost:3001/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSubmission),
      });
    } catch (e) {
      console.error('提交失敗', e);
    }
  };

  const handleToggleItem = (categoryId: string, itemId: string) => {
    setCategories(prev => prev.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          items: cat.items.map(item => 
            item.id === itemId ? { ...item, completed: !item.completed } : item
          )
        };
      }
      return cat;
    }));
    
    if (selectedCategory?.id === categoryId) {
      setSelectedCategory(prev => {
        if (!prev) return null;
        return {
          ...prev,
          items: prev.items.map(item => 
            item.id === itemId ? { ...item, completed: !item.completed } : item
          )
        };
      });
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Top App Bar */}
      <header className="fixed top-0 left-0 w-full h-16 bg-surface/80 backdrop-blur-md z-50 px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {currentView !== 'form' && (
            <button 
              onClick={() => {
                if (currentView === 'home') setCurrentView('form');
                else if (currentView === 'checklist') setCurrentView('home');
                else if (currentView === 'submitted') setCurrentView('home');
                else if (currentView === 'admin') setCurrentView('home');
              }}
              className="p-2 rounded-full hover:bg-surface-container-high transition-colors text-primary"
            >
              <ArrowLeft size={24} />
            </button>
          )}
          <h1 className="text-lg font-headline font-bold text-on-surface">
            {currentView === 'form' ? '檢查前置作業' :
             currentView === 'home' ? '實驗室檢查' : 
             currentView === 'admin' ? '後臺管理系統' :
             selectedCategory?.title || '實驗室檢查'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setCurrentView('admin')}
            className={cn(
              "p-2 rounded-full hover:bg-surface-container-high transition-colors",
              currentView === 'admin' ? "text-primary" : "text-on-surface/60"
            )}
          >
            <BarChart3 size={24} />
          </button>
          <button className="p-2 rounded-full hover:bg-surface-container-high transition-colors text-on-surface/60">
            <UserCircle size={28} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pt-24 pb-32 px-6 max-w-2xl mx-auto w-full">
        <AnimatePresence mode="wait">
          {currentView === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-10"
            >
              <section>
                <span className="text-[0.6875rem] font-bold uppercase tracking-[0.15em] text-primary mb-2 block">
                  組織管理系統
                </span>
                <h2 className="text-3xl font-headline font-extrabold text-on-surface tracking-tight mb-2">
                  實驗室檢查清單平台
                </h2>
                <p className="text-on-surface-variant font-medium">
                  按區域完成每日檢查任務，以維持實驗室安全標準。
                </p>
              </section>

              <div className="grid grid-cols-1 gap-6">
                {categories.map((category) => (
                  <CategoryCard 
                    key={category.id} 
                    category={category} 
                    onClick={() => handleCategoryClick(category)} 
                  />
                ))}
              </div>

              <section className="bg-primary/5 rounded-xl p-6 relative overflow-hidden">
                <div className="relative z-10">
                  <h4 className="font-headline text-lg font-bold">系統完整性</h4>
                  <p className="text-on-surface-variant text-sm">本週所有部門的協定完成率為 98.4%。</p>
                </div>
                <div className="absolute right-[-10px] top-[-10px] opacity-10">
                  <BarChart3 size={100} strokeWidth={1} fill="currentColor" />
                </div>
              </section>
            </motion.div>
          )}

          {currentView === 'form' && (
            <motion.div
              key="form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-10"
            >
              <section>
                <span className="text-[0.6875rem] font-bold uppercase tracking-widest text-tertiary">檢查前置作業</span>
                <h2 className="text-3xl font-headline font-extrabold text-on-surface mt-1">填寫基本資訊</h2>
                <p className="text-on-surface-variant font-medium mt-2">請在開始檢查前，確認您的身份與日期。</p>
              </section>

              <form onSubmit={handleStartChecklist} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider">檢查日期</label>
                  <input 
                    type="date" 
                    value={inspectionDate}
                    onChange={(e) => setInspectionDate(e.target.value)}
                    className="w-full p-4 bg-surface-container-low rounded-xl border-none focus:ring-2 focus:ring-primary transition-all font-medium"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-on-surface-variant uppercase tracking-wider">檢查人員姓名</label>
                  <input 
                    type="text" 
                    placeholder="請輸入您的姓名"
                    value={inspectorName}
                    onChange={(e) => setInspectorName(e.target.value)}
                    className="w-full p-4 bg-surface-container-low rounded-xl border-none focus:ring-2 focus:ring-primary transition-all font-medium"
                    required
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full py-5 bg-primary text-white rounded-xl font-headline font-bold text-lg shadow-xl shadow-primary/20 active:scale-95 transition-all flex items-center justify-center gap-3"
                >
                  開始檢查
                  <ArrowRight size={24} />
                </button>
              </form>
            </motion.div>
          )}

          {currentView === 'checklist' && selectedCategory && (
            <motion.div
              key="checklist"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-10"
            >
              <section>
                <div className="flex justify-between items-end mb-4">
                  <div>
                    <span className="text-[0.6875rem] font-bold uppercase tracking-widest text-tertiary">目前協定</span>
                    <h2 className="text-2xl font-headline font-extrabold text-on-surface mt-1">狀態報告</h2>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-headline font-bold text-primary">
                      {selectedCategory.items.filter(i => i.completed).length}
                      <span className="text-on-surface-variant/40 text-xl font-medium"> / {selectedCategory.items.length}</span>
                    </span>
                  </div>
                </div>
                <ProgressBar 
                  current={selectedCategory.items.filter(i => i.completed).length} 
                  total={selectedCategory.items.length} 
                />
                <p className="mt-3 text-sm text-on-surface-variant font-medium">
                  已完成 {selectedCategory.items.length} 項中的 {selectedCategory.items.filter(i => i.completed).length} 項 — 繼續加油！
                </p>
              </section>

              <div className="space-y-3">
                {selectedCategory.items.map((item) => (
                  <ChecklistItem 
                    key={item.id} 
                    item={item} 
                    onToggle={() => handleToggleItem(selectedCategory.id, item.id)} 
                  />
                ))}
              </div>

              <div className="mt-12">
                <button 
                  onClick={handleSubmitReport}
                  className="w-full py-5 bg-gradient-to-br from-primary to-primary-dim text-white rounded-xl font-headline font-bold text-lg shadow-xl shadow-primary/20 active:scale-95 transition-all flex items-center justify-center gap-3"
                >
                  <CheckCircle2 size={24} />
                  提交
                </button>
                <p className="text-center mt-4 text-[0.6875rem] font-bold text-on-surface-variant uppercase tracking-widest opacity-60">
                  提交內容將被封存
                </p>
              </div>
            </motion.div>
          )}

          {currentView === 'submitted' && (
            <motion.div
              key="submitted"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center justify-center py-20 text-center space-y-8"
            >
              <div className="w-24 h-24 bg-secondary/10 text-secondary rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 size={64} fill="currentColor" />
              </div>
              <div>
                <h2 className="text-3xl font-headline font-extrabold text-on-surface tracking-tight mb-2">
                  已提交
                </h2>
                <p className="text-on-surface-variant font-medium">
                  您的檢查報告已成功存檔。
                </p>
              </div>
              <div className="flex flex-col w-full gap-4 pt-8">
                <button 
                  onClick={() => setCurrentView('checklist')}
                  className="w-full py-4 bg-surface-container-high text-on-surface rounded-xl font-bold transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <ArrowLeft size={20} />
                  返回檢查清單
                </button>
                <button 
                  onClick={() => setCurrentView('home')}
                  className="w-full py-4 bg-primary/10 text-primary rounded-xl font-bold transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <LayoutIcon size={20} />
                  回到區域選擇
                </button>
                <button 
                  onClick={() => {
                    setCurrentView('form');
                    setInspectorName(''); // Reset for next time
                  }}
                  className="w-full py-4 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <UserCircle size={20} />
                  重新填寫資訊
                </button>
              </div>
            </motion.div>
          )}

          {currentView === 'records' && (
            <motion.div
              key="records"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <header className="mb-12">
                <p className="text-[0.6875rem] uppercase tracking-[0.15em] text-tertiary font-semibold mb-2">歷史存檔</p>
                <h2 className="text-4xl font-headline font-extrabold tracking-tight text-on-surface">每日完成紀錄</h2>
                <div className="mt-6 h-1 w-12 bg-primary rounded-full"></div>
              </header>

              <div className="space-y-12">
                {(Object.entries(
                  submissions.reduce((acc, sub) => {
                    const formattedDate = new Date(sub.date).toLocaleDateString('zh-TW');
                    if (!acc[formattedDate]) acc[formattedDate] = [];
                    acc[formattedDate].push(sub);
                    return acc;
                  }, {} as Record<string, Submission[]>)
                ) as [string, Submission[]][]).map(([dateGroup, subs]) => (
                  <section key={dateGroup}>
                    <div className="flex items-center gap-4 mb-6">
                      <h3 className="text-sm font-bold text-on-surface-variant uppercase tracking-widest">{dateGroup}</h3>
                      <div className="flex-grow h-[1px] bg-outline-variant/15"></div>
                    </div>
                    <div className="space-y-3">
                      {subs.map(record => (
                        <RecordCard key={record.id} record={{
                          id: record.id,
                          title: record.categoryTitle,
                          date: record.date,
                          time: record.timestamp,
                          completedCount: record.completedCount,
                          totalCount: record.totalCount,
                          icon: 'CheckCircle2',
                          iconBg: 'surface-container-highest',
                          description: `檢查人員：${record.inspectorName}`
                        }} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              <footer className="mt-20 py-10 border-t border-outline-variant/10 flex flex-col items-center text-center max-w-sm mx-auto">
                <History className="text-outline-variant/40 mb-4" size={32} />
                <p className="text-sm font-medium text-tertiary italic leading-relaxed">
                  “詳實紀錄的精確度是假設與發現之間的橋樑。”
                </p>
                <div className="mt-4 flex gap-1">
                  {[1, 2, 3].map(i => <div key={i} className="w-1 h-1 rounded-full bg-outline-variant"></div>)}
                </div>
              </footer>
            </motion.div>
          )}

          {currentView === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-10"
            >
              <header className="mb-8">
                <p className="text-[0.6875rem] uppercase tracking-[0.15em] text-primary font-bold mb-2">後臺管理系統</p>
                <h2 className="text-3xl font-headline font-extrabold text-on-surface tracking-tight">所有檢查紀錄</h2>
              </header>

              {submissions.length === 0 ? (
                <div className="text-center py-20 bg-surface-container-low rounded-xl border-2 border-dashed border-outline-variant/20">
                  <BarChart3 className="mx-auto text-outline-variant/40 mb-4" size={48} />
                  <p className="text-on-surface-variant font-medium">目前尚無任何提交紀錄</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {submissions.map((sub) => (
                    <div key={sub.id} className="bg-surface-container-lowest rounded-xl p-6 shadow-[0_4px_20px_rgba(42,52,57,0.04)] border-l-4 border-primary">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="font-headline font-bold text-lg text-on-surface">{sub.categoryTitle}</h4>
                          <p className="text-xs text-tertiary font-bold uppercase tracking-wider mt-1">
                            {sub.date} • {sub.timestamp}
                          </p>
                        </div>
                        <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-[10px] font-bold">
                          {sub.completedCount} / {sub.totalCount} 完成
                        </div>
                      </div>
                      <div className="flex items-center gap-3 py-3 border-t border-b border-outline-variant/10 mb-4">
                        <UserCircle size={20} className="text-on-surface-variant" />
                        <span className="text-sm font-semibold text-on-surface">檢查人：{sub.inspectorName}</span>
                      </div>
                      <div className="space-y-2">
                        {sub.items.map(item => (
                          <div key={item.id} className="flex items-center gap-2">
                            {item.completed ? (
                              <CheckCircle2 size={14} className="text-secondary" fill="currentColor" />
                            ) : (
                              <div className="w-3.5 h-3.5 rounded-full border border-outline-variant" />
                            )}
                            <span className={cn(
                              "text-xs",
                              item.completed ? "text-on-surface font-medium" : "text-on-surface-variant"
                            )}>
                              {item.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 w-full h-20 bg-white/80 backdrop-blur-md border-t border-outline-variant/15 px-6 flex items-center justify-around z-50">
        <button 
          onClick={() => {
            if (inspectorName.trim()) setCurrentView('home');
            else setCurrentView('form');
          }}
          className={cn(
            "flex flex-col items-center gap-1 px-6 py-2 rounded-xl transition-all active:scale-90",
            (currentView === 'home' || currentView === 'form') ? "text-primary bg-surface-container-low" : "text-on-surface/50"
          )}
        >
          <HomeIcon size={24} fill={(currentView === 'home' || currentView === 'form') ? "currentColor" : "none"} />
          <span className="text-[11px] font-bold uppercase tracking-wider">首頁</span>
        </button>
        <button 
          onClick={() => setCurrentView('records')}
          className={cn(
            "flex flex-col items-center gap-1 px-6 py-2 rounded-xl transition-all active:scale-90",
            currentView === 'records' ? "text-primary bg-surface-container-low" : "text-on-surface/50"
          )}
        >
          <History size={24} fill={currentView === 'records' ? "currentColor" : "none"} />
          <span className="text-[11px] font-bold uppercase tracking-wider">紀錄</span>
        </button>
      </nav>
    </div>
  );
}

function CategoryCard({ category, onClick }: CategoryCardProps) {
  const Icon = IconMap[category.icon] || Monitor;
  const isWorkArea = category.id === 'work-area';

  return (
    <div 
      onClick={onClick}
      className={cn(
        "group cursor-pointer rounded-xl p-8 flex flex-col transition-all duration-300 active:scale-[0.98]",
        isWorkArea 
          ? "bg-surface-container-lowest shadow-[0_4px_20px_rgba(42,52,57,0.04)] hover:shadow-[0_12px_40px_rgba(42,52,57,0.08)]" 
          : "bg-surface-container-low border border-outline-variant/15 hover:bg-surface-container-high"
      )}
    >
      <div className={cn(
        "w-14 h-14 rounded-xl flex items-center justify-center mb-10 transition-transform duration-300 group-hover:scale-110",
        isWorkArea ? "bg-primary-container text-primary" : "bg-secondary-container text-on-secondary-container"
      )}>
        <Icon size={30} />
      </div>
      <div>
        <h3 className="text-xl font-bold mb-2">{category.title}</h3>
        <p className="text-on-surface-variant text-sm mb-6 leading-relaxed">{category.description}</p>
        <div className={cn(
          "flex items-center font-semibold text-sm gap-2",
          isWorkArea ? "text-primary" : "text-secondary"
        )}>
          <span>{isWorkArea ? '開始檢查' : '開啟任務'}</span>
          <ArrowRight size={16} />
        </div>
      </div>
    </div>
  );
}

function ChecklistItem({ item, onToggle }: ChecklistItemProps) {
  return (
    <div 
      onClick={onToggle}
      className={cn(
        "flex items-center p-5 rounded-xl transition-all duration-200 cursor-pointer group",
        item.completed 
          ? "bg-surface-container-low opacity-80" 
          : "bg-surface-container-lowest shadow-[0_4px_12px_rgba(0,0,0,0.02)] border-l-4 border-primary/20"
      )}
    >
      <div className={cn(
        "w-7 h-7 rounded-lg flex items-center justify-center transition-colors",
        item.completed ? "bg-secondary" : "bg-surface-container-highest"
      )}>
        {item.completed && <Check size={18} className="text-white" strokeWidth={3} />}
      </div>
      <span className={cn(
        "ml-4 font-semibold transition-all",
        item.completed ? "line-through text-on-surface-variant" : "text-on-surface"
      )}>
        {item.label}
      </span>
    </div>
  );
}

function ProgressBar({ current, total }: { current: number, total: number }) {
  const percentage = (current / total) * 100;
  return (
    <div className="h-3 w-full bg-surface-container-highest rounded-full overflow-hidden">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${percentage}%` }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="h-full bg-gradient-to-r from-primary to-primary-dim rounded-full shadow-sm"
      />
    </div>
  );
}

function RecordCard({ record }: RecordCardProps) {
  const Icon = IconMap[record.icon] || CheckCircle2;
  const isBento = !!record.time;

  if (isBento) {
    return (
      <div className="bg-surface-container-lowest rounded-xl p-6 shadow-[0_12px_40px_rgba(42,52,57,0.04)] border-b-2 border-secondary">
        <div className="flex justify-between items-start mb-4">
          <Icon size={32} className="text-secondary" fill="currentColor" />
          <span className="text-[10px] font-bold text-tertiary uppercase tracking-tighter bg-surface-container-high px-2 py-1 rounded">
            {record.time}
          </span>
        </div>
        <h4 className="font-headline font-bold text-on-surface mb-1">{record.title}</h4>
        <p className="text-xs text-on-surface-variant mb-4">{record.description}</p>
        <div className="flex items-center gap-2">
          <div className="flex-grow h-1.5 bg-surface-container-high rounded-full overflow-hidden">
            <div className="h-full bg-secondary w-full"></div>
          </div>
          <span className="text-[10px] font-bold text-secondary">100%</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface-container-lowest rounded-xl p-5 flex items-center justify-between shadow-[0_12px_40px_rgba(42,52,57,0.04)] transition-all hover:bg-surface-container-low group">
      <div className="flex items-center gap-5">
        <div className={cn(
          "w-12 h-12 rounded-lg flex items-center justify-center",
          record.iconBg === 'secondary-container' ? "bg-secondary-container text-on-secondary-container" :
          record.iconBg === 'primary-container' ? "bg-primary-container text-on-primary-container" :
          "bg-surface-container-highest text-on-surface-variant"
        )}>
          <Icon size={24} />
        </div>
        <div>
          <h4 className="font-headline font-bold text-lg text-on-surface">{record.title}</h4>
          <p className="text-sm text-on-surface-variant font-medium">已完成 {record.completedCount}/{record.totalCount} 個項目</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="bg-secondary/10 text-secondary px-3 py-1 rounded-full flex items-center gap-1.5">
          <CheckCircle2 size={12} fill="currentColor" />
          <span className="text-[10px] font-bold uppercase tracking-wider">已驗證</span>
        </div>
        <ChevronRight size={20} className="text-outline-variant group-hover:text-primary transition-colors" />
      </div>
    </div>
  );
}
