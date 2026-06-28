import type {
  Chore,
  ChoreInstance,
  TeamMember,
  InstanceStatus,
} from "../../shared/types.js";

const json = { "Content-Type": "application/json" };

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  // members
  getMembers: () => req<TeamMember[]>("/api/members"),
  addMember: (name: string, color: string) =>
    req<TeamMember>("/api/members", {
      method: "POST",
      headers: json,
      body: JSON.stringify({ name, color }),
    }),
  deleteMember: (id: number) =>
    req<void>(`/api/members/${id}`, { method: "DELETE" }),

  // chores
  getChores: () => req<Chore[]>("/api/chores"),
  addChore: (chore: Omit<Chore, "id">) =>
    req<Chore>("/api/chores", {
      method: "POST",
      headers: json,
      body: JSON.stringify(chore),
    }),
  updateChore: (id: number, chore: Omit<Chore, "id">) =>
    req<Chore>(`/api/chores/${id}`, {
      method: "PUT",
      headers: json,
      body: JSON.stringify(chore),
    }),
  deleteChore: (id: number) =>
    req<void>(`/api/chores/${id}`, { method: "DELETE" }),

  // instances
  getInstances: (start: string, end: string) =>
    req<ChoreInstance[]>(`/api/instances?start=${start}&end=${end}`),
  setInstanceStatus: (id: number, status: InstanceStatus) =>
    req<ChoreInstance>(`/api/instances/${id}`, {
      method: "PATCH",
      headers: json,
      body: JSON.stringify({ status }),
    }),
};
