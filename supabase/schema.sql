-- 1. 建立 categories 表格
CREATE TABLE IF NOT EXISTS public.categories (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    color TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. 建立 checklist_items 表格
CREATE TABLE IF NOT EXISTS public.checklist_items (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. 建立 submissions 表格
CREATE TABLE IF NOT EXISTS public.submissions (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL REFERENCES public.categories(id),
    category_title TEXT NOT NULL,
    inspector_name TEXT NOT NULL,
    date DATE NOT NULL,
    timestamp TEXT NOT NULL,
    completed_count INTEGER NOT NULL,
    total_count INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. 建立 submission_items 表格
CREATE TABLE IF NOT EXISTS public.submission_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id TEXT NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    label TEXT NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT false
);

-- 設定 Row Level Security (RLS) - 假設我們允許匿名讀寫（針對簡單開發需求）
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Allow public read access to checklist_items" ON public.checklist_items FOR SELECT USING (true);
CREATE POLICY "Allow public read access to submissions" ON public.submissions FOR SELECT USING (true);
CREATE POLICY "Allow public insert to submissions" ON public.submissions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read access to submission_items" ON public.submission_items FOR SELECT USING (true);
CREATE POLICY "Allow public insert to submission_items" ON public.submission_items FOR INSERT WITH CHECK (true);


-- 5. 插入初始資料 (Initial Data)
INSERT INTO public.categories (id, title, description, icon, color) VALUES
('work-area', '工作區域', '針對個人桌面、實驗台及共享技術工作空間的安全協定。', 'Monitor', 'primary'),
('3d-printing', '3D 列印區', '驗證通風、樹脂處理及印表機校準狀態。', 'Box', 'secondary')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.checklist_items (id, category_id, label) VALUES
('work-area-1', 'work-area', '桌面整潔且有條理'),
('work-area-2', 'work-area', '電源已關閉'),
('work-area-3', 'work-area', '文件已妥善歸位'),
('work-area-4', 'work-area', '垃圾已清理'),
('work-area-5', 'work-area', '共享設備狀況正常'),
('3d-printing-1', '3d-printing', '3D 印表機已關閉電源'),
('3d-printing-2', '3d-printing', '列印平台已清理乾淨'),
('3d-printing-3', '3d-printing', '材料已妥善存放'),
('3d-printing-4', '3d-printing', '工具已歸位'),
('3d-printing-5', '3d-printing', '周邊區域已清掃')
ON CONFLICT (id) DO NOTHING;
