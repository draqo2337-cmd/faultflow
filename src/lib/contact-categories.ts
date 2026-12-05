export const CONTACT_CATEGORY_VALUES = [
  "content_issue",
  "model_request",
  "general_feedback",
] as const;

export const CONTACT_CATEGORIES = [
  { value: "content_issue", label: "Report a Content Issue" },
  { value: "model_request", label: "Request a Model/Error Code" },
  { value: "general_feedback", label: "General Feedback" },
] as const;

export type ContactCategory = (typeof CONTACT_CATEGORY_VALUES)[number];
