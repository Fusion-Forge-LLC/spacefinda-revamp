// Shapes for the account endpoints shared by guests and hosts (/user/me, /user/change-password, /user/delete)

// PATCH /user/me: send only what changed. Text fields and dateOfBirth clear with null or "".
// email/phone need the 6-digit code sent to the NEW address (emailCode/phoneCode).
export interface ProfileUpdateRequest {
  fullname?: string;
  dateOfBirth?: string | null;
  streetAddress?: string | null;
  bio?: string | null;
  additionalInformation?: string | null;
  // A Cloudinary image the page already uploaded; publicId must appear in the url. null removes it.
  profilePicture?: { url: string; publicId: string } | null;
  email?: string;
  emailCode?: string;
  phone?: string;
  phoneCode?: string;
}

export const NOTIFICATION_KEYS = [
  "bookingConfirmed",
  "newMessage",
  "checkInReminder",
  "payoutReleased",
  "damageClaimWindowAlert",
  "newReview",
  "bookingCancellation",
  "platformUpdates",
] as const;

export type NotificationKey = (typeof NOTIFICATION_KEYS)[number];

export type NotificationPreferences = Record<NotificationKey, boolean>;

// Everything is on by default except platformUpdates (per the spec)
export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  bookingConfirmed: true,
  newMessage: true,
  checkInReminder: true,
  payoutReleased: true,
  damageClaimWindowAlert: true,
  newReview: true,
  bookingCancellation: true,
  platformUpdates: false,
};

export interface NotificationPreferencesResponse {
  success: boolean;
  message: string;
  data?: { preferences?: Partial<NotificationPreferences> };
}

export interface ChangePasswordInput {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

// POST /apartments/{id}/views. The spec references TrackViewResponse but doesn't define it; only `counted`/`reason` are described.
export interface TrackViewResponse {
  success?: boolean;
  message?: string;
  data?: { counted?: boolean; reason?: string };
}
