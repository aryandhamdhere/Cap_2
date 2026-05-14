import axios from "axios";

const BASE = "http://localhost:8000/api";

export async function generateLiveDashboard(filename) {
  const res = await axios.post(`${BASE}/dashboard/generate`, { filename });
  return res.data;
}
