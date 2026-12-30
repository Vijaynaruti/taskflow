const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const request = async (url, options = {}) => {
  try {
    return await fetch(url, options);
  } catch {
    throw new Error(
      `Cannot connect to TaskFlow backend (${API_URL}). Run "npm run dev" from the project root folder (taskflow/) to start both backend and frontend.`
    );
  }
};

const handleResponse = async (response) => {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong with the request');
  }
  return data;
};

export const fetchTasks = async ({ search = '', status = 'All' } = {}) => {
  const params = new URLSearchParams();
  if (search.trim()) params.append('search', search.trim());
  if (status && status !== 'All') params.append('status', status);

  const query = params.toString() ? `?${params.toString()}` : '';
  const res = await request(`${API_URL}/tasks${query}`);
  return handleResponse(res);
};

export const createTask = async (taskData) => {
  const res = await request(`${API_URL}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(taskData),
  });
  return handleResponse(res);
};

export const updateTask = async (id, taskData) => {
  const res = await request(`${API_URL}/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(taskData),
  });
  return handleResponse(res);
};

export const deleteTask = async (id) => {
  const res = await request(`${API_URL}/tasks/${id}`, {
    method: 'DELETE',
  });
  return handleResponse(res);
};
