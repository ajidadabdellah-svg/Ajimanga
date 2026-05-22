export interface Manga {
  id: string;
  title: string; // Arabic main title
  titleEn: string; // English / alternate title
  cover: string; // Cover image URL
  banner: string; // Horizontal banner or blurred background
  categories: string[]; // ['أكشن', 'خيال']
  rating: number; // e.g. 4.9
  status: string; // 'مستمر' or 'مكتمل'
  chaptersCount: number;
  synopsis: string; // AR content description
  trendingRank?: number; // e.g., #1 رائج
  isHot?: boolean;
}

export interface Chapter {
  id: string;
  mangaId: string;
  number: number;
  title: string;
  timeAgo: string;
  isPremiumLocked: boolean;
  pages: string[]; // List of page images
}

export interface Comment {
  id: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  timeAgo: string;
  likes: number;
  loves: number;
  laughs: number;
  isAiResponse?: boolean;
}

export interface ReadingProgress {
  mangaId: string;
  mangaTitle: string;
  chapterNumber: number;
  progressPercent: number; // e.g. 75
  currentPage: number;
  totalPages: number;
  lastUpdated: string;
  postSlug?: string;
  postId?: string;
  chapterId?: string;
  chapterSlug?: string;
  cover?: string;
  banner?: string;
  lastChapterName?: string;
}

export interface ReaderSettings {
  direction: 'vertical' | 'horizontal';
  webtoonGap: 'none' | 'medium' | 'large';
  fullWidthImages: boolean;
  smartZoom: boolean;
  continuousScroll: boolean;
  comfortLevel: number; // 0 to 10 opacity percentage of eye comfort amber shade
}
