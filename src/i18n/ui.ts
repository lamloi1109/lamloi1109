import type { Lang } from '../data/groups';
export type { Lang };

export const ui = {
  vi: {
    featured: 'Dự án tiêu biểu', groups: 'Các mảng khác', skills: 'Kỹ năng', contact: 'Liên hệ',
    all: 'Tất cả', projects: 'dự án', viewCase: 'Xem chi tiết', back: '← Về trang chủ',
    context: 'Bối cảnh', problem: 'Bài toán', solution: 'Giải pháp', stack: 'Công nghệ',
    role: 'Vai trò', results: 'Kết quả', architecture: 'Kiến trúc',
    roles: { solo: 'Làm một mình', lead: 'Dev chính', team: 'Thành viên nhóm' },
    mockNote: 'Minh hoạ với dữ liệu giả lập', years: 'năm kinh nghiệm',
    skillsNote: 'Tự tổng hợp từ các dự án — số bên cạnh là số dự án dùng kỹ năng đó.',
    privacy: 'Các dự án là hệ thống nội bộ; tên công ty, dữ liệu và mã nguồn đã được ẩn.',
    pdf: 'Tải PDF', theme: 'Đổi giao diện sáng/tối',
  },
  en: {
    featured: 'Featured work', groups: 'Other areas', skills: 'Skills', contact: 'Contact',
    all: 'All', projects: 'projects', viewCase: 'Read case study', back: '← Back home',
    context: 'Context', problem: 'Problem', solution: 'Solution', stack: 'Tech stack',
    role: 'My role', results: 'Outcome', architecture: 'Architecture',
    roles: { solo: 'Solo', lead: 'Lead developer', team: 'Team member' },
    mockNote: 'Illustration with mock data', years: 'years of experience',
    skillsNote: 'Generated from the projects — the number is how many projects use each skill.',
    privacy: 'These are internal systems; company names, data and source code are withheld.',
    pdf: 'Download PDF', theme: 'Toggle light/dark',
  },
  zh: {
    featured: '代表專案', groups: '其他領域', skills: '技能', contact: '聯絡方式',
    all: '全部', projects: '個專案', viewCase: '查看詳情', back: '← 回首頁',
    context: '背景', problem: '問題', solution: '解決方案', stack: '技術',
    role: '我的角色', results: '成果', architecture: '架構',
    roles: { solo: '獨立開發', lead: '主要開發者', team: '團隊成員' },
    mockNote: '以模擬資料呈現的示意圖', years: '年經驗',
    skillsNote: '由各專案自動彙整 — 旁邊的數字是使用該技能的專案數。',
    privacy: '這些專案皆為內部系統；公司名稱、資料與原始碼均已隱去。',
    pdf: '下載 PDF', theme: '切換亮色／暗色',
  },
} as const;

export const langs: Lang[] = ['vi', 'en', 'zh'];
export const langLabel: Record<Lang, string> = { vi: 'VI', en: 'EN', zh: '中文' };
export const htmlLang: Record<Lang, string> = { vi: 'vi', en: 'en', zh: 'zh-Hant-TW' };

const rawBase =
  (typeof import.meta !== 'undefined' && (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
  '/lamloi1109';
export const basePath = rawBase === '/' ? '' : rawBase.replace(/\/+$/, '');

export const t = (lang: Lang) => ui[lang];
export const asset = (path: string) => `${basePath}${path.startsWith('/') ? path : `/${path}`}`;
export const href = (lang: Lang, path = '/') =>
  asset(lang === 'vi' ? path : `/${lang}${path === '/' ? '/' : path}`);
