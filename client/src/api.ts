import type {
  ApiErrorResponse, ApiResponse, BoardLink, Category, Page, Settings,
} from "./types";

const apiBase = import.meta.env.DEV ? "http://127.0.0.1:5151" : "";

export function resolveAssetUrl(value: string): string {
  return value.startsWith("/") && import.meta.env.DEV
    ? `${apiBase}${value}`
    : value;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    headers: options?.body
      ? { "Content-Type": "application/json", ...options.headers }
      : options?.headers,
  });
  if (response.status === 204) return undefined as T;

  const body = (await response.json()) as ApiResponse<T> | ApiErrorResponse;
  if (!response.ok || !body.success) {
    throw new Error(body.success ? "Une erreur est survenue" : body.error.message);
  }
  return body.data;
}

const json = (value: unknown) => JSON.stringify(value);

export const api = {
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
      }),
    }),
    remove: (id: string) => request<void>(`/api/links/${id}`, { method: "DELETE" }),
    uploadIcon: async (id: string, image: Blob) => {
      const response = await fetch(`${apiBase}/api/links/${id}/icon`, {
        method: "POST",
        headers: { "Content-Type": image.type },
        body: image,
      });
      const body = (await response.json()) as
        | ApiResponse<{ url: string }>
        | ApiErrorResponse;

      if (!response.ok || !body.success) {
        throw new Error(
          body.success ? "Échec du téléchargement" : body.error.message,
        );
      }

      return body.data;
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
    uploadBackground: async (theme: Settings["theme"], file: File) => {
      const response = await fetch(
        `${apiBase}/api/settings/background?theme=${theme}`,
        {
          method: "POST",
          headers: { "Content-Type": file.type },
          body: file,
        },
      );
      const body = (await response.json()) as
        | ApiResponse<{ url: string }>
        | ApiErrorResponse;

      if (!response.ok || !body.success) {
        throw new Error(
          body.success ? "Échec du téléchargement" : body.error.message,
        );
      }

      return body.data;
    },
    uploadLogo: async (image: Blob) => {
      const response = await fetch(
        `${apiBase}/api/settings/logo`,
        {
          method: "POST",
          headers: { "Content-Type": image.type },
          body: image,
        },
      );
      const body = (await response.json()) as
        | ApiResponse<{ url: string }>
        | ApiErrorResponse;

      if (!response.ok || !body.success) {
        throw new Error(
          body.success ? "Échec du téléchargement" : body.error.message,
        );
      }

      return body.data;
    },
  },
};
