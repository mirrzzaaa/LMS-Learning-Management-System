import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

async function sendInvoiceEmail({
  toEmail,
  userName,
  orderId,
  itemName,
  amount,
  type,
}: {
  toEmail: string;
  userName: string;
  orderId: string;
  itemName: string;
  amount: number;
  type: string;
}) {
  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

  const formattedAmount = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);

  const now = new Date().toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });

  const html = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>Invoice - ${itemName}</title>
  <style>
    * { box-sizing: border-box; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    body { margin: 0; padding: 0; background-color: #f0f4f3; }
    table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { border: 0; display: block; outline: none; -ms-interpolation-mode: bicubic; }
    a { text-decoration: none; }
    .email-wrapper { width: 100%; background-color: #f0f4f3; padding: 24px 16px; }
    .email-body { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #d1e8e2; }
    .header { background: #ffffff; padding: 32px; text-align: center; border-bottom: 1px solid #d1e8e2; }
    .header img { height: 56px; width: auto; max-width: 100%; object-fit: contain; margin: 0 auto; }
    .content { padding: 32px; }
    .invoice-box { background: #f8faf9; border: 1px solid #d1e8e2; border-radius: 10px; overflow: hidden; margin-bottom: 24px; }
    .order-id-row { padding: 14px 20px; border-bottom: 1px solid #d1e8e2; overflow: hidden; }
    .order-id-label { font-size: 10px; letter-spacing: 0.12em; color: #6b7280; float: left; padding-top: 2px; }
    .order-id-value { font-size: 11px; font-weight: bold; color: #004d40; font-family: monospace; float: right; word-break: break-all; max-width: 65%; text-align: right; }
    .detail-table { width: 100%; border-collapse: collapse; padding: 4px 20px 8px; display: block; }
    .detail-row td { padding: 10px 20px; font-size: 13px; color: #1a1a1a; border-bottom: 1px solid #e8f0ed; vertical-align: middle; }
    .detail-row td:first-child { color: #6b7280; width: 40%; }
    .detail-row td:last-child { text-align: right; }
    .detail-row:last-child td { border-bottom: none; }
    .type-badge { font-size: 11px; background: #e1f5ee; color: #0f6e56; padding: 3px 10px; border-radius: 20px; font-weight: bold; text-transform: capitalize; display: inline-block; }
    .total-bar { background: #004d40; padding: 16px 20px; overflow: hidden; }
    .total-label { font-size: 11px; color: rgba(255,255,255,0.55); letter-spacing: 0.1em; float: left; padding-top: 8px; }
    .total-amount { font-size: 20px; font-weight: bold; color: #ffffff; letter-spacing: -0.02em; float: right; }
    .info-box { background: #e1f5ee; border-left: 3px solid #004d40; border-radius: 0 8px 8px 0; padding: 14px 16px; margin-bottom: 28px; }
    .info-box p { color: #085041; font-size: 13px; margin: 0; line-height: 1.6; }
    .cta-button { display: block; background: #004d40; color: #ffffff !important; text-align: center; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: bold; letter-spacing: 0.02em; font-family: Arial, sans-serif; }
    .footer { background: #f8faf9; border-top: 1px solid #d1e8e2; padding: 20px 32px; text-align: center; }
    .footer p { margin: 0; }
    .footer-divider { width: 32px; height: 1px; background: #d1e8e2; margin: 12px auto 0; }
    @media only screen and (max-width: 480px) {
      .email-wrapper { padding: 12px 8px; }
      .header { padding: 24px 16px; }
      .content { padding: 20px 16px; }
      .order-id-label { float: none; display: block; margin-bottom: 4px; }
      .order-id-value { float: none; display: block; max-width: 100%; text-align: left; font-size: 10px; }
      .detail-row td { padding: 9px 16px; font-size: 12px; }
      .total-label { float: none; display: block; margin-bottom: 6px; padding-top: 0; }
      .total-amount { float: none; display: block; font-size: 18px; }
      .cta-button { font-size: 13px; padding: 13px 16px; }
      .footer { padding: 16px; }
    }
    @media only screen and (min-width: 481px) and (max-width: 768px) {
      .email-wrapper { padding: 20px 12px; }
      .content { padding: 28px 24px; }
      .footer { padding: 20px 24px; }
    }
  </style>
</head>
<body>
<div class="email-wrapper">
  <div class="email-body">
    <div class="header">
      <img src="https://qwylaetghgoiqvggumrj.supabase.co/storage/v1/object/public/assets/NORTISAI-PAHLAWAN-AIMU%20LOGO.png" alt="Nortis AI Academy" />
    </div>
    <div class="content">
      <p style="color:#1a1a1a;font-size:15px;margin:0 0 6px;font-family:Arial,sans-serif;">Hi <strong>${userName}</strong>,</p>
      <p style="color:#6b7280;font-size:13px;margin:0 0 24px;line-height:1.6;font-family:Arial,sans-serif;">Your payment has been confirmed. Here is your transaction invoice.</p>
      <div class="invoice-box">
        <div class="order-id-row">
          <span class="order-id-label">ORDER ID</span>
          <span class="order-id-value">${orderId}</span>
          <div style="clear:both;"></div>
        </div>
        <table role="presentation" width="100%" style="border-collapse:collapse;">
          <tr class="detail-row">
            <td style="color:#6b7280;padding:10px 20px;font-size:13px;font-family:Arial,sans-serif;border-bottom:1px solid #e8f0ed;width:40%;">Item</td>
            <td style="color:#1a1a1a;text-align:right;padding:10px 20px;font-size:13px;font-family:Arial,sans-serif;border-bottom:1px solid #e8f0ed;">${itemName}</td>
          </tr>
          <tr class="detail-row">
            <td style="color:#6b7280;padding:10px 20px;font-size:13px;font-family:Arial,sans-serif;border-bottom:1px solid #e8f0ed;">Type</td>
            <td style="text-align:right;padding:10px 20px;border-bottom:1px solid #e8f0ed;"><span class="type-badge">${type}</span></td>
          </tr>
          <tr class="detail-row">
            <td style="color:#6b7280;padding:10px 20px;font-size:13px;font-family:Arial,sans-serif;">Date</td>
            <td style="color:#1a1a1a;text-align:right;padding:10px 20px;font-size:13px;font-family:Arial,sans-serif;">${now} WIB</td>
          </tr>
        </table>
        <div class="total-bar">
          <span class="total-label">TOTAL PAYMENT</span>
          <span class="total-amount">${formattedAmount}</span>
          <div style="clear:both;"></div>
        </div>
      </div>
      <div class="info-box">
        <p>${type === "membership" ? "Your Premium membership is now active. Enjoy unlimited access to all courses!" : "You now have full access to this course. Start learning from your dashboard."}</p>
      </div>
      <a href="https://lms.nortis.ai/student/home" class="cta-button">Go to Dashboard &rarr;</a>
    </div>
    <div class="footer">
      <p style="color:#6b7280;font-size:12px;margin:0 0 4px;font-family:Arial,sans-serif;">Need help? Reach us at</p>
      <p style="color:#004d40;font-size:12px;font-weight:bold;font-family:Arial,sans-serif;">hai@nortis.ai</p>
      <div class="footer-divider"></div>
    </div>
  </div>
</div>
</body>
</html>
`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Nortis AI Academy <noreply@lms.nortis.ai>",
      to: [toEmail],
      subject: `Payment Confirmed - ${itemName}`,
      html,
    }),
  });

  const result = await res.json();
  console.log("Invoice email result:", result);
  return result;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  try {
    const body = await req.json();
    const {
      order_id,
      transaction_status,
      signature_key,
      gross_amount,
      status_code,
    } = body;

    const serverKey = Deno.env.get("MIDTRANS_SERVER_KEY") ?? "";
    const rawString =
      order_id +
      status_code +
      Number(gross_amount).toFixed(0) +
      serverKey;
    const hashBuffer = await crypto.subtle.digest(
      "SHA-512",
      new TextEncoder().encode(rawString),
    );
    const expectedSignature = Array.from(
      new Uint8Array(hashBuffer),
    )
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    if (signature_key !== expectedSignature) {
      console.warn("Signature Mismatch!");
    }

    const { data: updatedData, error: updateError } =
      await supabase
        .from("transactions")
        .update({ status: transaction_status })
        .eq("order_id", order_id.trim())
        .select()
        .single();

    if (updateError || !updatedData) {
      return new Response(
        JSON.stringify({ error: "Not found" }),
        { status: 200 },
      );
    }

    if (
      transaction_status === "settlement" ||
      transaction_status === "capture"
    ) {
      const userId = updatedData.user_id;
      const { data: userRecord } = await supabase
        .from("users")
        .select("name, email")
        .eq("user_id", userId)
        .single();

      if (!userRecord?.email)
        return new Response(
          JSON.stringify({ error: "User not found" }),
          { status: 200 },
        );

      if (updatedData.plan_id) {
        // --- LOGIKA FIX LIFETIME / 9999 BULAN ---
        const endDate = new Date();
        const durationMonths = 9999; // Nilai dari input lifetime kamu

        if (durationMonths >= 120) {
          // Jika durasi >= 10 tahun (120 bulan), set sebagai lifetime ke 2099
          endDate.setFullYear(2099, 11, 31);
        } else {
          endDate.setMonth(endDate.getMonth() + 1);
        }

        await supabase.from("memberships").upsert(
          {
            user_id: userId,
            plan_id: updatedData.plan_id,
            start_date: new Date().toISOString().split("T")[0],
            end_date: endDate.toISOString().split("T")[0],
            amount: updatedData.amount,
          },
          { onConflict: "user_id" },
        );

        await supabase
          .from("users")
          .update({ membership_status: "Premium" })
          .eq("user_id", userId);

        await sendInvoiceEmail({
          toEmail: userRecord.email,
          userName: userRecord.name || "Student",
          orderId: order_id,
          itemName: "Premium Membership",
          amount: updatedData.amount,
          type: "membership",
        });
      } else if (updatedData.course_id) {
        await supabase.from("user_course_progress").upsert(
          {
            user_id: userId,
            course_id: updatedData.course_id,
            is_completed: false,
          },
          { onConflict: "user_id,course_id" },
        );

        const { data: courseRecord } = await supabase
          .from("courses")
          .select("title")
          .eq("course_id", updatedData.course_id)
          .single();

        await sendInvoiceEmail({
          toEmail: userRecord.email,
          userName: userRecord.name || "Student",
          orderId: order_id,
          itemName: courseRecord?.title || "Course",
          amount: updatedData.amount,
          type: "course",
        });
      }
    }

    return new Response(JSON.stringify({ message: "OK" }), {
      status: 200,
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 200 },
    );
  }
});