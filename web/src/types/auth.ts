export const PERAN_LABELS = ["admin", "petugas"] as const;

export type Role = (typeof PERAN_LABELS)[number];

export interface SessionUser {
  id: string;
  email: string;
  nama: string;
  peran: Role;
}

export const PERAN_NAMA: Record<Role, string> = {
  admin: "Admin",
  petugas: "Petugas",
};

export function isRole(value: string): value is Role {
  return (PERAN_LABELS as readonly string[]).includes(value);
}
