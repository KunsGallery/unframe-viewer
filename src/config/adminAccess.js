// Replace these with the actual Google emails allowed to access UNFRAME Admin.
export const ADMIN_EMAILS = [
  'gallerykuns@gmail.com',
  'sylove887@gmail.com',
];

export function isAdminEmail(email) {
  if (!email) {
    return false;
  }

  return ADMIN_EMAILS.map((item) => item.trim().toLowerCase()).includes(email.trim().toLowerCase());
}
