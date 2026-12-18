import axios from "axios";
import Setting from "../models/Setting.js";

// Which SMS gateway sends OTPs is an admin choice (Settings > SMS/OTP), not
// a code decision — a buyer of this app might already run Twilio or MSG91
// instead of Fast2SMS. Each branch falls back to the matching env var so
// Royal Matrimony's existing Fast2SMS setup keeps working unconfigured.
//
// Note on MSG91/DLT: Indian carriers require SMS templates to be
// pre-registered (DLT) before they'll deliver — that registration is a
// business-side process with MSG91, not something this code can do for you.
// This sends `message` as-is, which works once a matching template exists.
export async function sendOtpSms(phone, message) {
  const settings = (await Setting.findOne()) || {};
  const sms = settings.sms || {};
  const provider = sms.provider || "fast2sms";

  if (provider === "twilio") {
    const accountSid = sms.twilio?.accountSid || process.env.TWILIO_ACCOUNT_SID;
    const authToken = sms.twilio?.authToken || process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = sms.twilio?.fromNumber || process.env.TWILIO_FROM_NUMBER;
    if (!accountSid || !authToken || !fromNumber) {
      throw new Error("Twilio isn't configured — set it up in Settings > SMS/OTP");
    }
    await axios.post(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      new URLSearchParams({ To: `+91${phone}`, From: fromNumber, Body: message }),
      {
        auth: { username: accountSid, password: authToken },
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      },
    );
    return;
  }

  if (provider === "msg91") {
    const authKey = sms.msg91?.authKey || process.env.MSG91_AUTH_KEY;
    if (!authKey) {
      throw new Error("MSG91 isn't configured — set it up in Settings > SMS/OTP");
    }
    const res = await axios.post(
      "https://control.msg91.com/api/v5/otp",
      {
        mobile: `91${phone}`,
        message,
        sender: sms.msg91?.senderId || undefined,
        template_id: sms.msg91?.templateId || undefined,
      },
      { headers: { authkey: authKey, "Content-Type": "application/json" } },
    );
    if (res.data?.type !== "success") {
      throw new Error(res.data?.message || "MSG91 send failed");
    }
    return;
  }

  // fast2sms (default)
  const apiKey = sms.fast2sms?.apiKey || process.env.FAST2SMS_API_KEY;
  if (!apiKey) {
    throw new Error("Fast2SMS isn't configured — set it up in Settings > SMS/OTP");
  }
  const res = await axios.post(
    "https://www.fast2sms.com/dev/bulkV2",
    { route: "q", message, language: "english", numbers: phone },
    { headers: { authorization: apiKey, "Content-Type": "application/json" } },
  );
  if (!res.data.return) {
    throw new Error(res.data.message || "Fast2SMS send failed");
  }
}
