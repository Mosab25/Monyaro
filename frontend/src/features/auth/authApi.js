function extractError(data, fallback = 'Request failed') {
  if (data && typeof data.error === 'string' && data.error.trim()) return data.error.trim();
  return fallback;
}

async function parseJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function fetchSession() {
  const response = await fetch('/api/auth/me.php', { credentials: 'include' });
  const data = await parseJson(response);
  if (!response.ok) {
    throw new Error(extractError(data, 'Failed to fetch session'));
  }

  return {
    user: data?.user || null,
    csrfToken: data?.csrf_token || ''
  };
}

export async function registerWithEmail({ name, email, password }) {
  const response = await fetch('/api/auth/register.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password })
  });
  const data = await parseJson(response);
  if (!response.ok) {
    throw new Error(extractError(data, 'Unable to create account'));
  }
  return {
    user: data?.user || null,
    csrfToken: data?.csrf_token || ''
  };
}

export async function loginWithEmail({ email, password }) {
  const response = await fetch('/api/auth/login.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await parseJson(response);
  if (!response.ok) {
    throw new Error(extractError(data, 'Unable to log in'));
  }
  return {
    user: data?.user || null,
    csrfToken: data?.csrf_token || ''
  };
}

export async function logoutSession(csrfToken) {
  const response = await fetch('/api/auth/logout.php', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken || ''
    },
    body: JSON.stringify({})
  });
  const data = await parseJson(response);
  if (!response.ok) {
    throw new Error(extractError(data, 'Unable to log out'));
  }
}

export async function importGuestTransactions({ csrfToken, transactions }) {
  const response = await fetch('/api/guest/import-transactions.php', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken || ''
    },
    body: JSON.stringify({ transactions })
  });

  const data = await parseJson(response);
  if (!response.ok) {
    throw new Error(extractError(data, 'Unable to import guest data'));
  }

  return { importedCount: Number(data?.imported_count || 0) };
}
