import type {
  ApiResponse,
  AuthResponse,
  CreatedInvitationResponse,
  DashboardResponse,
  FileListResponse,
  ArchiveListResponse,
  SearchResponse,
  ActivityResponse,
  Invitation,
  PublicUser,
  SystemStatusResponse,
  UserRole,
  UserStatus,
} from '@pcc/api-types';

import { publicConfigFromEnv } from '@pcc/config';

export const publicConfig = publicConfigFromEnv(import.meta.env as Record<string, string | undefined>);
const apiBaseUrl = publicConfig.apiBaseUrl;

function csrfToken(): string {
  const match = document.cookie.split('; ').find((part) => part.startsWith('pcc_csrf='));
  return match ? decodeURIComponent(match.slice('pcc_csrf='.length)) : '';
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly requestId?: string) { super(message); }
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = init.method ?? 'GET';
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      accept: 'application/json',
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...(method !== 'GET' ? { 'x-csrf-token': csrfToken(), 'x-pcc-request': '1' } : {}),
      ...init.headers,
    },
    });
  } catch (caught) {
    // Preserve cancellation so the auth session timeout can report it accurately.
    if (caught instanceof DOMException && caught.name === 'AbortError') throw caught;
    throw new ApiError('ارتباط با سرور برقرار نشد.', 0);
  }
  let body: ApiResponse<T>;
  try { body = (await response.json()) as ApiResponse<T>; }
  catch { throw new ApiError('پاسخ سرور معتبر نیست.', response.status, response.headers.get('x-request-id') ?? undefined); }
  if (!response.ok || !body.ok) {
    if (response.status === 401 && !path.includes('/auth/')) window.dispatchEvent(new Event('pcc:unauthorized'));
    throw new ApiError(body.ok ? `HTTP ${response.status}` : body.error.message, response.status, body.requestId);
  }
  return body.data;
}

export function fetchSystemStatus(signal?: AbortSignal): Promise<SystemStatusResponse> {
  return api<SystemStatusResponse>('/api/v1/system/status', signal ? { signal } : {});
}

export function fetchMe(signal?: AbortSignal): Promise<AuthResponse> {
  return api<AuthResponse>('/api/v1/auth/me', signal ? { signal } : {});
}

export function login(username: string, password: string): Promise<AuthResponse> {
  return api<AuthResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function register(token: string, username: string, displayName: string, password: string): Promise<AuthResponse> {
  return api<AuthResponse>('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ token, username, displayName, password }),
  });
}

export function logout(): Promise<{ loggedOut: boolean }> {
  return api('/api/v1/auth/logout', { method: 'POST', body: '{}' });
}

export function updateProfile(displayName: string, bio: string): Promise<{ user: PublicUser }> {
  return api('/api/v1/profile', {
    method: 'PATCH',
    body: JSON.stringify({ displayName, bio }),
  });
}

export function changePassword(currentPassword: string, newPassword: string): Promise<{ passwordChanged: boolean }> {
  return api('/api/v1/auth/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function fetchUsers(query = ''): Promise<{ users: PublicUser[] }> {
  const params = query ? `?q=${encodeURIComponent(query)}` : '';
  return api(`/api/v1/users${params}`);
}

export function updateUser(id: string, changes: { role?: UserRole; status?: UserStatus }): Promise<{ updated: boolean }> {
  return api(`/api/v1/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  });
}

export function fetchInvitations(): Promise<{ invitations: Invitation[] }> {
  return api('/api/v1/invitations');
}

export function createInvitation(role: UserRole, expiresInHours: number): Promise<CreatedInvitationResponse> {
  return api('/api/v1/invitations', {
    method: 'POST',
    body: JSON.stringify({ role, expiresInHours }),
  });
}

export function revokeInvitation(id: string): Promise<{ revoked: boolean }> {
  return api(`/api/v1/invitations/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' });
}


export function fetchDashboard(): Promise<DashboardResponse> {
  return api('/api/v1/dashboard');
}

export function fetchActivity(limit = 20, offset = 0): Promise<ActivityResponse> {
  return api(`/api/v1/activity?limit=${limit}&offset=${offset}`);
}


export function fetchFiles(folderId: string | null): Promise<FileListResponse> {
  return api(`/api/v1/files${folderId ? `?folderId=${encodeURIComponent(folderId)}` : ''}`);
}
export function createFolder(name: string, parentId: string | null): Promise<unknown> {
  return api('/api/v1/files/folders', { method: 'POST', body: JSON.stringify({ name, parentId }) });
}
export async function uploadFile(file: File, folderId: string | null): Promise<unknown> {
  const csrf = document.cookie.split('; ').find((part) => part.startsWith('pcc_csrf='))?.slice(9) ?? '';
  const params = new URLSearchParams({ name: file.name, ...(folderId ? { folderId } : {}) });
  const response = await fetch(`${apiBaseUrl}/api/v1/files/upload?${params}`, { method: 'POST', credentials: 'include', headers: { 'x-csrf-token': decodeURIComponent(csrf), 'x-pcc-request': '1' }, body: file });
  const body = await response.json() as ApiResponse<unknown>;
  if (!response.ok || !body.ok) throw new Error(body.ok ? `HTTP ${response.status}` : body.error.message);
  return body.data;
}
export function updateFile(id: string, name: string, folderId: string | null): Promise<unknown> {
  return api(`/api/v1/files/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ name, folderId }) });
}
export function deleteFile(id: string): Promise<unknown> {
  return api(`/api/v1/files/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' });
}
export function deleteFolder(id: string): Promise<unknown> {
  return api(`/api/v1/files/folders/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' });
}
export function fileDownloadUrl(id: string): string { return `${apiBaseUrl}/api/v1/files/${encodeURIComponent(id)}/download`; }


export function fetchArchive(q = '', type = '', sort = 'archived'): Promise<ArchiveListResponse> {
  const params = new URLSearchParams({ q, type, sort });
  return api(`/api/v1/files/archive?${params}`);
}
export function archiveItems(action: 'archive' | 'restore', fileIds: string[] = [], folderIds: string[] = []): Promise<unknown> {
  return api('/api/v1/files/archive', { method: 'POST', body: JSON.stringify({ action, fileIds, folderIds }) });
}


export function searchAll(q: string, type: string, archive: string, sort: string, offset: number): Promise<SearchResponse> {
  return api(`/api/v1/search?${new URLSearchParams({ q, type, archive, sort, offset: String(offset), limit: '20' })}`);
}

export interface GiftCatalogItem { id: string; name: string; emoji: string; price_stars: number; upgrade_stars: number; supply: number | null; minted: number; category?: string; description?: string }
export interface OwnedGift { id: string; serial: number; unique_slug: string | null; backdrop: string | null; pattern: string | null; resale_price_stars: number | null; name: string; emoji: string; upgrade_stars: number; sender_username: string | null; message?: string | null; is_anonymous?: number; is_displayed?: number }
export interface MarketGift { id: string; serial: number; unique_slug: string; resale_price_stars: number; name: string; emoji: string; owner_username: string }
export interface GiftsResponse { balance: number; catalog: GiftCatalogItem[]; mine: OwnedGift[]; market: MarketGift[];
  transactions?: { id: string; delta: number; reason: string; created_at: string }[];
  items?: ProfileItem[]; myItems?: { item_id: string }[];
  customization?: { avatar_decoration_id: string | null; banner_id: string | null; effect_id: string | null; accent_color: string } | null }
export function fetchGifts(): Promise<GiftsResponse> { return api<GiftsResponse>('/api/v1/gifts'); }
export function buyGift(giftId: string, toUsername: string, message = '', anonymous = false): Promise<unknown> { return api('/api/v1/gifts/buy', { method: 'POST', body: JSON.stringify({ giftId, toUsername, message, anonymous }) }); }
export function upgradeGift(ownedId: string): Promise<unknown> { return api('/api/v1/gifts/upgrade', { method: 'POST', body: JSON.stringify({ ownedId }) }); }
export function transferGift(ownedId: string, toUsername: string): Promise<unknown> { return api('/api/v1/gifts/transfer', { method: 'POST', body: JSON.stringify({ ownedId, toUsername }) }); }
export function listGift(ownedId: string, priceStars: number): Promise<unknown> { return api('/api/v1/gifts/list', { method: 'POST', body: JSON.stringify({ ownedId, priceStars }) }); }
export function buyListing(ownedId: string): Promise<unknown> { return api('/api/v1/gifts/buy-listing', { method: 'POST', body: JSON.stringify({ ownedId }) }); }
export function grantStars(username: string, amount: number): Promise<unknown> { return api('/api/v1/stars/grant', { method: 'POST', body: JSON.stringify({ username, amount }) }); }
export function createGiftToken(): Promise<{ token: string }> { return api('/api/v1/gifts/token', { method: 'POST', body: JSON.stringify({}) }); }
export interface ProfileItem { id: string; item_type: string; name: string; emoji: string; css: string; price_stars: number; admin_only: number }
export function buyProfileItem(itemId: string): Promise<unknown> { return api('/api/v1/gifts/items/buy', { method: 'POST', body: JSON.stringify({ itemId }) }); }
export function customizeProfile(type: string, itemId: string | null, accentColor?: string): Promise<unknown> { return api('/api/v1/gifts/customize', { method: 'POST', body: JSON.stringify({ type, itemId, accentColor }) }); }
export function setGiftDisplayed(ownedId: string, displayed: boolean): Promise<unknown> { return api('/api/v1/gifts/display', { method: 'POST', body: JSON.stringify({ ownedId, displayed }) }); }
