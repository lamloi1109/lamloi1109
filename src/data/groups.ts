export type Lang = 'vi' | 'en' | 'zh';
type L = Record<Lang, string>;
export interface Group { id: string; title: L; summary: L; items: L[]; tags: string[] }

export const groups: Group[] = [
  {
    id: 'erp',
    title: { vi: 'Tùy biến TIPTOP ERP', en: 'TIPTOP ERP customisation', zh: 'TIPTOP ERP 客製開發' },
    summary: {
      vi: 'Hơn 90 chương trình và báo cáo Genero 4GL trên Oracle đã viết mới hoặc chỉnh sửa qua khoảng 120 yêu cầu thay đổi (2023-2026) cho các phòng nhân sự, kế hoạch, kế toán, thu mua, môi trường và kỹ thuật - kèm khoảng 30 bảng tùy biến, triển khai và phân quyền.',
      en: 'More than 90 Genero 4GL programs and reports on Oracle written or modified across about 120 change requests (2023-2026) for HR, planning, accounting, purchasing, environment and engineering - with about 30 custom tables, deployment and permissions.', zh: '在 Oracle 上新增或修改超過 90 支 Genero 4GL 程式與報表，處理約 120 項變更需求（2023-2026），服務人資、生管、會計、採購、環保與工程等部門 — 另含約 30 張客製資料表、部署與權限設定。',
    },
    items: [
      { vi: 'Số hoá biểu mẫu giấy đo hiệu suất chuyền (chuẩn hoá 3NF đầu-thân đơn)', en: 'Digitised paper line-efficiency forms (3NF header/detail)', zh: '將產線效率紙本表單數位化（3NF 單頭／單身）' },
      { vi: 'Phiếu lĩnh vật tư & phân tích xuất kho theo loại vật tư', en: 'Material requisitions & issue analysis by item type', zh: '領料單與依物料類別的發料分析' },
      { vi: 'Module giao dịch liên kết (transfer pricing)', en: 'Related-party transaction (transfer pricing) module', zh: '關係人交易（移轉訂價）模組' },
      { vi: 'Ngân sách khấu hao, chi phí, nhiên liệu, trực ca đêm, suất ăn', en: 'Depreciation budget, costing, fuel, night-shift duty, meal ordering', zh: '折舊預算、成本、燃料、夜班值勤、訂餐' },
      { vi: 'Lương & nhân sự - khoản thưởng trên bảng lương, tiền trực ca đêm, phân tích tăng ca', en: 'Payroll & HR - bonus items, night-duty pay, overtime analysis', zh: '薪資與人事 — 薪資單獎金項目、夜班值勤津貼、加班分析' },
      { vi: 'Hệ thống quản lý kết quả phân tích nước của phòng môi trường', en: 'Water-analysis results management for the environment department', zh: '環保部門的水質分析結果管理系統' },
      { vi: 'Thiết lập số ngày sản xuất đặc biệt cho lập lịch APS, cảnh báo vật liệu đặc biệt trên kế hoạch', en: 'Special production-day settings for APS scheduling, special-material alerts on the plan', zh: 'APS 排程的特殊生產天數設定、計畫上的特殊物料提醒' },
      { vi: 'Cập nhật hàng loạt giờ công chuẩn từ Excel trong một transaction (Python + SQL*Loader)', en: 'Bulk update of standard labour hours from Excel in one transaction (Python + SQL*Loader)', zh: '在單一交易中由 Excel 批次更新標準工時（Python + SQL*Loader）' },
    ],
    tags: ['Genero 4GL', 'Oracle', 'ERP', 'Crystal Reports', 'Python'],
  },
  {
    id: 'esg',
    title: { vi: 'Năng lượng & tuân thủ EU', en: 'Energy & EU compliance', zh: '能源與歐盟法規遵循' },
    summary: {
      vi: 'Kết nối số liệu năng lượng và carbon vào ERP, chuẩn bị dữ liệu cho hộ chiếu pin số (Digital Product Passport) của EU.',
      en: 'Feeding energy and carbon data into the ERP and preparing data for the EU battery Digital Product Passport.', zh: '將能源與碳排資料接入 ERP，並為歐盟電池數位產品護照（Digital Product Passport）準備資料。',
    },
    items: [
      { vi: 'API nhận số đo đồng hồ năng lượng (ISO 50001) vào ERP', en: 'API ingesting energy-meter readings (ISO 50001) into the ERP', zh: '接收能源電表讀數（ISO 50001）進 ERP 的 API' },
      { vi: 'Truy vết dấu chân CO₂ theo sản phẩm', en: 'Per-product CO₂ footprint traceability', zh: '依產品追溯 CO₂ 足跡' },
      { vi: 'Mã hoá trường QR cho hộ chiếu pin số EU & trạm kiểm tra tem', en: 'QR field encoding for the EU battery passport & label check station', zh: '歐盟電池護照的 QR 欄位編碼與標籤檢查站' },
      { vi: 'App giám sát trạm quan trắc nước thải & khí thải - cảnh báo vượt ngưỡng, tra cứu, xuất Excel', en: 'Wastewater & emission monitoring-station app - threshold alarms, lookup, Excel export', zh: '廢水與廢氣監測站程式 — 超標告警、查詢、匯出 Excel' },
      { vi: 'Bộ báo cáo tái chế sản phẩm & bao bì (EPR), đối chiếu doanh thu với khối lượng bán ra', en: 'Product & packaging recycling (EPR) reports, reconciling revenue against volume sold', zh: '產品與包裝回收（EPR）報表，核對營收與銷售量' },
    ],
    tags: ['PHP', 'Python', 'C#', 'Oracle', 'API', 'ESG'],
  },
  {
    id: 'bi',
    title: { vi: 'BI & báo cáo quản trị', en: 'BI & management reporting', zh: 'BI 與管理報表' },
    summary: {
      vi: 'Xây và bảo trì các báo cáo BI gửi định kỳ cho ban quản lý, kèm việc truy nguyên và sửa dữ liệu bất thường.',
      en: 'Building and maintaining BI reports delivered on a schedule to management, plus tracing and fixing data anomalies.', zh: '建置並維護定期寄送給管理層的 BI 報表，並追查、修正異常資料。',
    },
    items: [
      { vi: 'Ngân sách & phân tích chi phí - lợi ích qua 6 năm liên tiếp', en: 'Budget & cost-benefit analysis across 6 consecutive years', zh: '連續 6 年的預算與成本效益分析' },
      { vi: 'Tỷ lệ sử dụng điện theo đơn vị, chi phí nhiên liệu theo tháng', en: 'Electricity usage by unit, monthly fuel cost', zh: '各單位用電比例、每月燃料成本' },
      { vi: 'Hiệu suất chuyền acid & đóng gói, theo dõi hạn châm acid của lệnh sản xuất', en: 'Acid & packing line efficiency, acid-filling deadline tracking per work order', zh: '加酸與包裝產線效率、工單加酸期限追蹤' },
      { vi: 'Lịch sử cảnh báo tồn kho khi cài đặt sản phẩm', en: 'Stock-alert history at product setup', zh: '產品設定時的庫存提醒歷史' },
    ],
    tags: ['BI', 'SQL', 'Oracle', 'Reporting'],
  },
  {
    id: 'stations',
    title: { vi: 'App trạm QR & Android', en: 'QR station & Android apps', zh: 'QR 站別程式與 Android App' },
    summary: {
      vi: 'Bộ ứng dụng WinForms và Android cho xưởng - in tem, quét kiểm tra, nhập kho, xuất hàng, bàn giao giữa bộ phận.',
      en: 'A suite of WinForms and Android apps for the floor - label printing, scan checks, warehouse receiving, shipping, departmental handover.', zh: '一系列供現場使用的 WinForms 與 Android 程式 — 列印標籤、掃描檢查、入庫、出貨、部門間交接。',
    },
    items: [
      { vi: 'Trạm quét đa sản phẩm, tích hợp đầu đọc công nghiệp & tính OEE', en: 'Multi-product scan station with industrial readers & OEE', zh: '多產品掃描站，整合工業讀碼器並計算 OEE' },
      { vi: 'In tem QR, nhập kho bằng mã vạch, quét xuất hàng theo kế hoạch', en: 'QR label printing, barcode receiving, planned-shipment scanning', zh: '列印 QR 標籤、條碼入庫、依計畫掃描出貨' },
      { vi: 'Vòng đời khuôn - thiết lập khuôn tại trạm quét, đồng bộ ERP, thống kê lượng dùng & tuổi thọ', en: 'Mold lifecycle - mold setup at the scan station, ERP sync, usage & lifetime statistics', zh: '模具生命週期 — 在掃描站設定模具、同步 ERP、統計使用量與壽命' },
      { vi: 'Trạm quét chạy offline - lưu SQLite tại chỗ, tự tải lên khi có mạng', en: 'Offline-capable scan station - local SQLite, automatic upload when back online', zh: '可離線運作的掃描站 — 本地 SQLite，連線後自動上傳' },
      { vi: 'Quét giao nhận hàng giữa hai nhà máy, đối chiếu với phiếu chuyển trên ERP, có unit test', en: 'Inter-plant shipping/receiving scan reconciled against ERP transfer notes, unit-tested', zh: '兩廠之間的出貨／收貨掃描，與 ERP 調撥單核對，具單元測試' },
      { vi: 'App kiểm kê - phát sinh phiếu, nhập kiểm kê, tra cứu tổng hợp', en: 'Stocktake app - count-sheet generation, count entry, summary lookup', zh: '盤點程式 — 產生盤點單、輸入盤點、彙總查詢' },
      { vi: 'App Android tra cứu thông số & vị trí linh kiện', en: 'Android app for part spec & location lookup', zh: '查詢零件規格與位置的 Android App' },
      { vi: 'App chứng từ kế toán xuất PDF/Excel', en: 'Accounting voucher app with PDF/Excel export', zh: '會計傳票程式，可匯出 PDF／Excel' },
    ],
    tags: ['VB.NET', 'C#', 'WinForms', 'Android', 'Crystal Reports', 'SQLite'],
  },
  {
    id: 'ai',
    title: { vi: 'Developer tooling & AI', en: 'Developer tooling & AI', zh: '開發工具與 AI' },
    summary: {
      vi: 'Công cụ giúp nhóm phát triển ERP làm nhanh và ít lỗi hơn, trong đó có các MCP server cho AI agent.',
      en: 'Tools that make the ERP team faster and less error-prone, including MCP servers for AI agents.', zh: '協助 ERP 開發團隊做得更快、更少出錯的工具，包含供 AI agent 使用的 MCP server。',
    },
    items: [
      { vi: 'MCP server sinh khung & kiểm tra chương trình Genero 4GL', en: 'MCP server that scaffolds & validates Genero 4GL programs', zh: '產生並檢查 Genero 4GL 程式骨架的 MCP server' },
      { vi: 'Công cụ đồng bộ triển khai từ môi trường test lên production', en: 'Deploy sync tool from test to production', zh: '從測試環境同步部署到正式環境的工具' },
      { vi: 'Module xuất báo cáo bảo dưỡng song ngữ ra PDF đúng theo mẫu biểu giấy', en: 'Bilingual maintenance-report PDF export matching the paper form', zh: '依紙本表單格式匯出雙語保養報告 PDF 的模組' },
      { vi: 'App Electron tự động sao lưu qua FTP', en: 'Electron app for automated FTP backups', zh: '透過 FTP 自動備份的 Electron 程式' },
      { vi: 'Bộ tài liệu & skill onboarding cho lập trình viên mới', en: 'Onboarding docs & agent skills for new developers', zh: '新進開發人員的文件與 onboarding skill' },
      { vi: 'Điều phối phát hành chương trình của cả nhóm qua 3 môi trường (VN → TW test → TW production)', en: 'Release coordination for the team across 3 environments (VN → TW test → TW production)', zh: '協調團隊程式在 3 個環境的發佈（越南 → 台灣測試 → 台灣正式）' },
      { vi: 'Vận hành - chuyển máy chủ, đổi mail host, xử lý sự cố CSDL tại xưởng', en: 'Operations - server migration, mail-host switch, shop-floor database incidents', zh: '維運 — 伺服器搬遷、郵件主機切換、現場資料庫事故處理' },
    ],
    tags: ['Python', 'MCP', 'AI agents', 'Genero 4GL', 'Electron', 'Node.js'],
  },
];
