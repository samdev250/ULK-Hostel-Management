import { randomBytes } from 'node:crypto';

export function generateBookingReference() {
  return `INSH-${new Date().getUTCFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
}
