import { Order, OrderItemsResponse, OrdersResponse, User } from './types';
import { isEANVrac, makeProxiedUrl } from './constants';

interface FetchWithJsonOptions {
  method?: string;
  body?: object;
  bearerToken?: string;
  returnResponse?: boolean;
}

export class ShouldReauthenticateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ShouldReauthenticateError';
  }
}

let fetchFn = fetch;
let mockFetched = false;

async function fetchWithJson(path: string, { method = 'GET', body, bearerToken, returnResponse }: FetchWithJsonOptions) {
  const headers: HeadersInit = {};
  if (bearerToken)
    headers['Authorization'] = `Bearer ${bearerToken}`;

  if (body)
    headers['Content-Type'] = 'application/json';

  if (!mockFetched && import.meta.env.DEV) {
    mockFetched = true;
    try {
      fetchFn = (await import('@/development/mock')).mockFetch;
    } catch (e) {
      console.error(e);
    }
  }

  const response = await fetchFn(makeProxiedUrl('UPA_URL') + path, {
    method, headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const responseText = await response.text();

    let responseJson;
    try {
      responseJson = JSON.parse(responseText);
    } catch (e) {
      console.error('Response not ok, failed parsing as json', response, e);
    }

    let errorMessage = `${response.statusText}: ${responseText}`;
    if (responseJson && responseJson.message)
      errorMessage = responseJson.message;
    
    throw new (response.status == 401 ? ShouldReauthenticateError : Error)(errorMessage);
  }

  if (returnResponse)
    return response;
  
  return response.json();
}

interface LoginResponse {
  token: string;
  user_roles: string[];
  refresh_token: string;
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  return await fetchWithJson('/jwt-api/login', {
    method: 'POST',
    body: {
      username,
      password,
      device_reg_id: null,
    }
  });
}

export async function logout(bearerToken: string): Promise<void> {
  await fetchWithJson('/jwt-api/logout', {
    method: 'PATCH',
    bearerToken,
    returnResponse: true,
  });
}

export async function refreshToken(refreshToken: string): Promise<LoginResponse> {
  return await fetchWithJson('/jwt-api/token/refresh', {
    method: 'POST',
    body: {
      'refresh_token': refreshToken,
    }
  });
}

export async function userProfile(bearerToken: string): Promise<User> {
  return await fetchWithJson('/jwt-api/ro/users/profile', {
    method: 'GET',
    bearerToken,
  });
}

export async function changeStatus(status: 'online' | 'offline', bearerToken: string): Promise<User> {
  return await fetchWithJson('/jwt-api/ro/users/change-status', {
    method: 'PATCH',
    body: {
      status,
    },
    bearerToken,
    returnResponse: true,
  });
}

export async function receivedOrders(bearerToken: string): Promise<OrdersResponse> {
  return await fetchWithJson('/jwt-api/ro/orders/picker/received?limit=1000&page=1', {
    method: 'GET',
    bearerToken,
  });
}

export async function activeOrders(bearerToken: string): Promise<OrdersResponse> {
  return await fetchWithJson('/jwt-api/ro/orders/active?limit=1000&page=1', {
    method: 'GET',
    bearerToken,
  });
}

export async function allocatePicker(orderId: number, bearerToken: string): Promise<void> {
  return await fetchWithJson('/jwt-api/ro/orders/allocate-picker/' + orderId, {
    method: 'PATCH',
    bearerToken,
    returnResponse: true,
  });
}

export async function orderShow(orderId: number | string, bearerToken: string): Promise<Order> {
  return await fetchWithJson('/jwt-api/ro/orders/show/' + orderId, {
    method: 'GET',
    bearerToken,
  });
}

export async function externalOrderItems(externalOrderId: string, bearerToken: string): Promise<OrderItemsResponse> {
  return await fetchWithJson(`/ws-delivery/orders/${externalOrderId}/items`, {
    method: 'GET',
    bearerToken,
  });
}

export async function replaceItem(orderId: number, oldItemId: number,
  newEAN: string, quantity: number, bearerToken: string): Promise<void>
{
  return await fetchWithJson(`/jwt-api/ro/orders/items/${orderId}/replace-item`, {
    method: 'PUT',
    body: {
      oldItemId,
      quantity: quantity.toString(),
      newProductEanCode: newEAN,
      isVrac: isEANVrac(newEAN).toString(),
    },
    bearerToken,
  });
}

export async function addExtraItem(orderId: number, ean: string, quantity: number, bearerToken: string): Promise<void> {
  return await fetchWithJson('/jwt-api/ro/orders/items/' + orderId, {
    method: 'POST',
    body: {
      productEanCode: ean,
      quantity,
      doNotGroup: 0,
      isVrac: isEANVrac(ean).toString(),
    },
    bearerToken,
    returnResponse: true,
  });
}

export async function setFinalAmount(orderId: number, finalAmount: number, bearerToken: string): Promise<void> {
  return await fetchWithJson('/jwt-api/ro/orders/set-final-amount/' + orderId, {
    method: 'POST',
    body: {
      orderId,
      finalAmount,
    },
    bearerToken,
  });
}

export async function generateSelfScanCode(orderId: number, bearerToken: string): Promise<void> {
  return await fetchWithJson('/jwt-api/ro/orders/generate-self-scan-code/' + orderId, {
    method: 'POST',
    body: {
      orderId,
    },
    bearerToken,
  });
}

export async function finishOrder(orderId: number, bearerToken: string): Promise<void> {
  return await fetchWithJson('/jwt-api/ro/orders/finish-picking/' + orderId, {
    method: 'PATCH',
    bearerToken,
  });
}
