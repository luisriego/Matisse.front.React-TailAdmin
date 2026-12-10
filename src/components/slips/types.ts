/** Shape of a slip record as returned by the backend slip endpoints. */
export interface SlipRecord {
  id: string;
  residentUnitId?: string | null;
  amount?: number | null;
  status?: string | null;
  dueDate?: string | null;
  paidAt?: string | null;
  createdAt?: string | null;
}