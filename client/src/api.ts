import type {
  ApiErrorResponse, ApiResponse, BoardLink, Category, ChangeVersions,
  DashboardOrder, DashboardSnapshot, ImportSummary, Page, Settings,
} from "@/types";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function resolveAssetUrl(value: string): string {
  return value;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: options?.body
      ? { "Content-Type": "application/json", ...options.headers }
      : options?.headers,
  });
  if (response.status === 204) return undefined as T;

  const body = (await response.json()) as ApiResponse<T> | ApiErrorResponse;
  if (!response.ok || !body.success) {
    if (!body.success) {
      throw new ApiError(
        body.error.status,
        body.error.code,
        body.error.message,
      );
    }
    throw new Error("Une erreur est survenue");
  }
  return body.data;
}

/** Envoi binaire brut (image) — la réponse contient l'URL de l'asset stocké. */
async function uploadBinary(path: string, body: Blob): Promise<{ url: string }> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": body.type },
    body,
  });
  const json = (await response.json()) as ApiResponse<{ url: string }> | ApiErrorResponse;
  if (!response.ok || !json.success) {
    throw new Error(json.success ? "Échec du téléchargement" : json.error.message);
  }
  return json.data;
}

const json = (value: unknown) => JSON.stringify(value);

export const api = {
  changes: {
    get: () => request<ChangeVersions>("/api/changes"),
  },
  dashboard: {
    get: () => request<DashboardSnapshot>("/api/dashboard"),
    reorder: (revision: number, order: DashboardOrder) =>
      request<DashboardSnapshot>("/api/dashboard/order", {
        method: "PUT",
        body: json({ revision, ...order }),
      }),
  },
  pages: {
    list: () => request<Page[]>("/api/pages"),
    create: (item: Page) => request<Page>("/api/pages", { method: "POST", body: json(item) }),
    update: (item: Page) => request<Page>(`/api/pages/${item.id}`, {
      method: "PUT", body: json({ name: item.name, position: item.position }),
    }),
    remove: (id: string) => request<void>(`/api/pages/${id}`, { method: "DELETE" }),
  },
  categories: {
    list: () => request<Category[]>("/api/categories"),
    create: (item: Category) => request<Category>("/api/categories", { method: "POST", body: json(item) }),
    update: (item: Category) => request<Category>(`/api/categories/${item.id}`, {
      method: "PUT", body: json({ pageId: item.pageId, name: item.name, position: item.position }),
    }),
    remove: (id: string) => request<void>(`/api/categories/${id}`, { method: "DELETE" }),
  },
  links: {
    list: () => request<BoardLink[]>("/api/links"),
    create: (item: BoardLink) => request<BoardLink>("/api/links", { method: "POST", body: json(item) }),
    update: (item: BoardLink) => request<BoardLink>(`/api/links/${item.id}`, {
      method: "PUT",
      body: json({
        categoryId: item.categoryId, title: item.title,
        description: item.description, url: item.url, domain: item.domain,
        icon: item.icon, position: item.position,
        deepLink: item.deepLink, deepLinkScope: item.deepLinkScope,
      }),
    }),
    remove: (id: string) => request<void>(`/api/links/${id}`, { method: "DELETE" }),
    uploadIcon: (id: string, image: Blob) => uploadBinary(`/api/links/${id}/icon`, image),
    fetchIconSource: async (url: string): Promise<Blob> => {
      const response = await fetch(`/api/links/icon-source?url=${encodeURIComponent(url)}`);
      if (!response.ok) throw new Error("Impossible de télécharger l'image distante");
      return response.blob();
    },
    removeIcon: (id: string, url?: string) =>
      request<void>(
        `/api/links/${id}/icon${url ? `?url=${encodeURIComponent(url)}` : ""}`,
        { method: "DELETE" },
      ),
  },
  settings: {
    get: () => request<Settings>("/api/settings"),
    update: (item: Settings) => request<Settings>("/api/settings", { method: "PUT", body: json(item) }),
    uploadBackground: (theme: Settings["theme"], file: File) =>
      uploadBinary(`/api/settings/background?theme=${theme}`, file),
    uploadLogo: (image: Blob) => uploadBinary("/api/settings/logo", image),
  },
  bookmarks: {
    import: (html: string) =>
      request<ImportSummary>("/api/import", {
        method: "POST",
        headers: { "Content-Type": "text/html" },
        body: html,
      }),
    export: async () => {
      const response = await fetch("/api/export");
      if (!response.ok) throw new Error("Échec de l'export des favoris");
      return response.text();
    },
  },
};
