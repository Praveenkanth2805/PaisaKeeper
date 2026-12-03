import appJson from "../../app.json";

export const APP_CONFIG = {
  name: "PaisaKeeper",
  tagline: "Your Money. Your Control.",
  version: appJson.expo.version,
  currency: "INR",
  currencySymbol: "₹",
  locale: "en-IN",
  country: "IN",
  timezone: "Asia/Kolkata"
} as const;
