export type Page = { id: string; name: string; position: number };

export type Category = {
  id: string;
  pageId: string;
  name: string;
  position: number;
};

export type DeepLinkDevice = "android" | "ios" | "desktop";
export type DeepLink = { url: string; devices: DeepLinkDevice[] };

export type BoardLink = {
  id: string;
  categoryId: string;
  title: string;
  description: string | null;
  url: string;
  domain: string | null;
  icon: string | null;
  position: number;
  deepLinks: DeepLink[];
};

export type Theme = "dark" | "light";
export type CardStyle = "glass" | "solid";
export type LayoutUnit = "%" | "px";
export type Language = "fr" | "en";

export type Settings = {
  title: string;
  description: string;
  theme: Theme;
  accent: string;
  cardStyle: CardStyle;
  showClock: boolean;
  logo: string;
  darkBgType: string;
  darkBgValue: string;
  lightBgType: string;
  lightBgValue: string;
  darkOverlay: number;
  lightOverlay: number;
  shellWidthDesktop: number;
  shellWidthDesktopUnit: LayoutUnit;
  shellWidthTablet: number;
  shellWidthTabletUnit: LayoutUnit;
  shellWidthMobile: number;
  shellWidthMobileUnit: LayoutUnit;
  gridColumnsDesktop: number;
  gridColumnsTablet: number;
  gridColumnsMobile: number;
  cardMinWidth: number;
  language: Language;
  timeZone: string;
};

export type ImportSummary = {
  pages: number;
  categories: number;
  links: number;
  skipped: number;
};

export type ChangeVersions = {
  dashboard: number;
  settings: number;
};

export type DashboardSnapshot = {
  revision: number;
  pages: Page[];
  categories: Category[];
  links: BoardLink[];
};

export type DashboardOrder = {
  pages: Pick<Page, "id" | "position">[];
  categories: Pick<Category, "id" | "pageId" | "position">[];
  links: Pick<BoardLink, "id" | "categoryId" | "position">[];
};

export type ApiResponse<T> = { success: true; data: T };
export type ApiErrorResponse = {
  success: false;
  error: { status: number; code: string; message: string };
};
