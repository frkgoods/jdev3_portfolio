'use strict';

window.AdminAPI = (function () {
  let onUnauthorized = null;

  function setUnauthorizedHandler(fn) {
    onUnauthorized = fn;
  }

  async function request(url, opts = {}) {
    const isForm = opts.body instanceof FormData;
    const headers = { ...(opts.headers || {}) };
    if (!isForm && opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, {
      credentials: 'include',
      ...opts,
      headers,
      body: isForm ? opts.body : (opts.body !== undefined ? JSON.stringify(opts.body) : undefined)
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : null;

    if (res.status === 401 && !url.includes('/api/auth/login') && !url.includes('/api/auth/me')) {
      if (typeof onUnauthorized === 'function') onUnauthorized();
      throw new Error('Session expired. Please sign in again.');
    }
    if (!res.ok || (data && data.ok === false)) {
      const msg = (data && data.error) || `Request failed (${res.status})`;
      throw new Error(msg);
    }
    return data ? data.data : res;
  }

  return {
    setUnauthorizedHandler,
    get: (url) => request(url),
    post: (url, body) => request(url, { method: 'POST', body }),
    put: (url, body) => request(url, { method: 'PUT', body }),
    patch: (url, body) => request(url, { method: 'PATCH', body }),
    del: (url) => request(url, { method: 'DELETE' }),
    uploadFiles: async (fileList) => {
      const fd = new FormData();
      [...fileList].forEach((f) => fd.append('files', f));
      return request('/api/admin/uploads', { method: 'POST', body: fd });
    }
  };
})();
