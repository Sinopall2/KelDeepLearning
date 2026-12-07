/**
 * Hanya admin yang memiliki akun/login. Warga memakai portal publik tanpa sesi,
 * sehingga bukan nilai `peran` pada tabel User.
 */
export const PERAN_LABELS = ["admin"] as const;

export type Role = (typeof PERAN_LABELS)[number];

export interface SessionUser {
  id: string;
  email: string;
  nama: string;
  peran: Role;
}

export const PERAN_NAMA: Record<Role, string> = {
  admin: "Admin",
};

export function isRole(value: string): value is Role {
  return (PERAN_LABELS as readonly string[]).includes(value);
}
