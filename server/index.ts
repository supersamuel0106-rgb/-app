import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// 載入環境變數
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Supabase 初始化
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("錯誤: 未設定 SUPABASE_URL 或 SUPABASE_SERVICE_KEY 環境變數");
  // 不立即終止，允許其他不需要 DB 的路由（若有的話）或單純拋出警告
}

const supabase = createClient(supabaseUrl || '', supabaseKey || '');

// Middleware 設定
app.use(cors());
app.use(express.json());

// API 路由

// 1. 取得所有檢查分類及其相關係項清單
app.get('/api/categories', async (req, res) => {
  try {
    // 獲取分類
    const { data: categoriesData, error: catError } = await supabase
      .from('categories')
      .select('*')
      .order('id', { ascending: false });

    if (catError) throw catError;

    // 獲取所有項目
    const { data: itemsData, error: itemError } = await supabase
      .from('checklist_items')
      .select('*');

    if (itemError) throw itemError;

    // 將項目組合到對應的分類中
    const categoriesWithItems = categoriesData.map((category) => {
      return {
        ...category,
        items: itemsData
          .filter(item => item.category_id === category.id)
          .map(item => ({
            id: item.id,
            label: item.label,
            completed: false // 預設未完成
          }))
      };
    });

    res.json(categoriesWithItems);
  } catch (error) {
    console.error('取得分類失敗:', error);
    res.status(500).json({ error: '內部伺服器錯誤' });
  }
});

// 2. 獲取所有歷史提交紀錄
app.get('/api/submissions', async (req, res) => {
  try {
    // 獲取所有提交
    const { data: submissionsData, error: subError } = await supabase
      .from('submissions')
      .select('*')
      .order('created_at', { ascending: false });

    if (subError) throw subError;

    // 獲取所有提交的項目細節
    const { data: submissionItemsData, error: itemError } = await supabase
      .from('submission_items')
      .select('*');

    if (itemError) throw itemError;

    // 將項目整合回提交紀錄
    const fullSubmissions = submissionsData.map(sub => {
      return {
        id: sub.id,
        categoryId: sub.category_id,
        categoryTitle: sub.category_title,
        inspectorName: sub.inspector_name,
        date: sub.date,
        timestamp: sub.timestamp,
        completedCount: sub.completed_count,
        totalCount: sub.total_count,
        items: submissionItemsData
          .filter(item => item.submission_id === sub.id)
          .map(item => ({
            id: item.item_id,
            label: item.label,
            completed: item.completed
          }))
      };
    });

    res.json(fullSubmissions);
  } catch (error) {
    console.error('獲取提交紀錄失敗:', error);
    res.status(500).json({ error: '內部伺服器錯誤' });
  }
});

// 3. 新增一筆檢查結果提交
app.post('/api/submissions', async (req, res) => {
  try {
    const { 
      id, 
      categoryId, 
      categoryTitle, 
      inspectorName, 
      date, 
      timestamp, 
      items, 
      completedCount, 
      totalCount 
    } = req.body;

    // 寫入提交紀錄主檔
    const { error: insertError } = await supabase
      .from('submissions')
      .insert([
        {
          id,
          category_id: categoryId,
          category_title: categoryTitle,
          inspector_name: inspectorName,
          date,
          timestamp,
          completed_count: completedCount,
          total_count: totalCount
        }
      ]);

    if (insertError) throw insertError;

    // 寫入對應的每個檢查細項狀態
    const submissionItemsPayload = items.map((item: any) => ({
      submission_id: id,
      item_id: item.id,
      label: item.label,
      completed: item.completed
    }));

    const { error: itemsInsertError } = await supabase
      .from('submission_items')
      .insert(submissionItemsPayload);

    if (itemsInsertError) throw itemsInsertError;

    res.status(201).json({ message: '提交成功' });
  } catch (error) {
    console.error('新增提交失敗:', error);
    res.status(500).json({ error: '內部伺服器錯誤' });
  }
});

// 啟動伺服器
app.listen(PORT, () => {
  console.log(`[Backend] 伺服器正在執行，監聽連接埠: ${PORT}`);
});
