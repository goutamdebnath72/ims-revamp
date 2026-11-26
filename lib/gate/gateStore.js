// lib/gate/gateStore.js
//
// The real store of the one-time codes (the rules are in the shared package, dsp-shared/gateCodes): the table ims.gate_codes (IMS's schema inside the intranet's database). Only the SHA-256 of a code is stored.
// consume() is ONE UPDATE ... WHERE used_at IS NULL AND expires_at > now RETURNING ticket_no, so two requests with the same code cannot both win, even on two server copies: Postgres lets only one of them update the row.
// Exports: prismaCodeStore(). Read by: app/api/gate/route.js (issues) and app/enter/route.js (redeems).

import prisma from "@/lib/prisma.js";

export function prismaCodeStore() {
  return {
    async insert({ codeHash, ticketNo, expiresAt, ip }) {
      await prisma.$executeRaw`INSERT INTO ims.gate_codes (code_hash, ticket_no, expires_at, ip) VALUES (${codeHash}, ${ticketNo}, ${expiresAt.toUTC().toISO()}::timestamptz, ${ip})`;
    },
    async consume(codeHash, now) {
      const rows = await prisma.$queryRaw`UPDATE ims.gate_codes SET used_at = ${now.toUTC().toISO()}::timestamptz WHERE code_hash = ${codeHash} AND used_at IS NULL AND expires_at > ${now.toUTC().toISO()}::timestamptz RETURNING ticket_no`;
      return rows[0]?.ticket_no ?? null;
    },
    async sweep(before) {
      await prisma.$executeRaw`DELETE FROM ims.gate_codes WHERE expires_at < ${before.toUTC().toISO()}::timestamptz`;
    },
  };
}
