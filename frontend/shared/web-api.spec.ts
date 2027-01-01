import { AxiosError, AxiosHeaders } from 'axios';
import { createWebApi, getApiErrorMessage } from './web-api';

function client(isPublic = false) {
  const refresh = jest.fn().mockResolvedValue({ accessToken: 'new' });
  const onExpired = jest.fn();
  const api = createWebApi({
    baseURL: '/api/v1',
    accessToken: () => null,
    refresh,
    isPublic: () => isPublic,
    onExpired,
  });
  const adapter = jest.fn(async (config) => {
    const response = { config, headers: new AxiosHeaders(), statusText: '', data: {} };
    throw new AxiosError('Unauthorized', '401', config, undefined, { ...response, status: 401 });
  });
  api.defaults.adapter = adapter;
  return { api, adapter, refresh, onExpired };
}

it('limits a protected request to one refresh and one retry', async () => {
  const { api, adapter, refresh, onExpired } = client();
  await expect(api.get('/profile')).rejects.toThrow('Unauthorized');
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(adapter).toHaveBeenCalledTimes(2);
  expect(adapter.mock.calls[1][0].headers.Authorization).toBe('Bearer new');
  expect(onExpired).not.toHaveBeenCalled();
});

it('leaves public route errors to the caller', async () => {
  const { api, refresh, onExpired } = client(true);
  await expect(api.post('/login')).rejects.toThrow('Unauthorized');
  expect(refresh).not.toHaveBeenCalled();
  expect(onExpired).not.toHaveBeenCalled();
});

it('expires the session when refresh fails', async () => {
  const { api, refresh, onExpired } = client();
  refresh.mockResolvedValue(null);
  await expect(api.get('/profile')).rejects.toThrow('Unauthorized');
  expect(onExpired).toHaveBeenCalledTimes(1);
});

it('unwraps successful responses', async () => {
  const { api } = client();
  api.defaults.adapter = async (config) => ({
    config, status: 200, statusText: 'OK', headers: {}, data: { success: true, data: { id: 42 } },
  });
  expect((await api.get('/profile')).data).toEqual({ id: 42 });
});

it.each(['invalid', ['invalid'], { message: ['invalid'] }])('extracts validation messages from %j', (message) => {
  const error = { isAxiosError: true, response: { data: { message } } };
  expect(getApiErrorMessage(error, 'fallback')).toBe('invalid');
});
