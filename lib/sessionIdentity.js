// lib/sessionIdentity.js
//
// How IMS turns an IMS user row into the identity kept in the session, in ONE place, so the sign-in page (lib/auth.js) and the intranet's IMS button (app/enter/route.js) make exactly the same session.
// Exports: toSessionUser(row, loginShift), vendorSessionUser(account, loginShift), userToToken(user). No database and no framework here, so it is tested alone.

/** The identity NextAuth keeps for the person, from an IMS `users` row (with its department). */
export function toSessionUser(row, loginShift) {
  return {
    id: row.id,
    name: row.name,
    ticketNo: row.ticketNo,
    role: row.role,
    emailSail: row.emailId,
    emailNic: row.emailIdNic,
    sailPNo: row.sailPNo,
    departmentCode: row.department?.code,
    loginShift,
    designation: row.designation,
    department: row.department?.name,
    mobileNo: row.contactNo,
  };
}

/**
 * The identity of a VENDOR's shared login (a row of ims.vendor_accounts). The vendors are not DSP employees and have no department in the intranet; the fields that IMS's screens have always read for them keep the values they had
 * (department "C & IT (TECH)", designation "N/A"), so nothing in IMS that works today stops working.
 */
export function vendorSessionUser(account, loginShift) {
  return {
    id: account.id,
    name: account.display_name,
    ticketNo: account.login_id,
    role: account.role,
    emailSail: null,
    emailNic: null,
    sailPNo: null,
    departmentCode: 98540,
    loginShift,
    designation: "N/A",
    department: "C & IT (TECH)",
    mobileNo: null,
  };
}

/** The fields copied from the identity into the signed token (NextAuth's jwt callback does the same copy on a password sign-in). */
export function userToToken(user) {
  return {
    role: user.role,
    name: user.name,
    ticketNo: user.ticketNo,
    emailSail: user.emailSail,
    emailNic: user.emailNic,
    sailPNo: user.sailPNo,
    departmentCode: user.departmentCode,
    loginShift: user.loginShift,
    designation: user.designation,
    department: user.department,
    mobileNo: user.mobileNo,
  };
}
