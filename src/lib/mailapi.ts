const BASE_URL = 'https://api.mail.tm';

export async function getDomains() {
  const res = await fetch(`${BASE_URL}/domains`);
  return res.json();
}

export async function createAccount(address: string, password: string) {
  const res = await fetch(`${BASE_URL}/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, password }),
  });
  if (!res.ok) throw new Error('Gagal membuat akun email.');
  return res.json();
}

export async function getToken(address: string, password: string) {
  const res = await fetch(`${BASE_URL}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, password }),
  });
  if (!res.ok) throw new Error('Gagal mendapatkan akses token');
  return res.json();
}

export async function getMessages(token: string) {
  const res = await fetch(`${BASE_URL}/messages`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Gagal memuat pesan');
  return res.json();
}

export async function getMessageDetails(id: string, token: string) {
  const res = await fetch(`${BASE_URL}/messages/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}
