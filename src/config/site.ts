export const SITE_NAME = "The Sanctuary Keepers";
export const SITE_SHORT = "TSK International";
export const TAGLINE = "For Kingdom of God";
export const PRESIDENT_NAME = "Brother Sunday Okotie";
export const PHONE = "+2348032072216";
export const PHONE_SECONDARY = "+2347088008031";
export const PHONES = [
  { number: PHONE, whatsapp: "https://wa.me/2348032072216", note: "Also on WhatsApp" },
  { number: PHONE_SECONDARY, whatsapp: "https://wa.me/2347088008031", note: "Also on WhatsApp" },
] as const;
export const WHATSAPP_URL = PHONES[0].whatsapp;
export const EMAIL = "president@tskinternational.org";
export const FACEBOOK_URL = "https://www.facebook.com/thesanctuarykeepers/";
export const INSTAGRAM_URL = "https://www.instagram.com/thesanctuarykeepers/";
export const YOUTUBE_URL = "https://www.youtube.com/channel/UCcpHddDLcVzkFX2m7tbqkDA";
export const APPLICATION_FORM_URL = "http://bit.ly/TSKApplicationForm1";
export const REPORT_ISSUE_URL = "https://bit.ly/tsk-Report-an-issue";
// TODO: replace with the Get Help connection link
export const GET_HELP_URL = "";
export const GET_HELP_LINK = GET_HELP_URL || WHATSAPP_URL;
