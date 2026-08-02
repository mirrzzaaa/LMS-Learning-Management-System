import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";

const app = new Hono().basePath("/midtrans-pay");

app.use(
  "*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "apikey",
      "x-client-info",
    ],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

app.post("/", async (c) => {
  try {
    const MIDTRANS_SERVER_KEY = Deno.env.get(
      "MIDTRANS_SERVER_KEY",
    );
    const { course, user } = await c.req.json();

    const isMembership = course.plan_id ? true : false;
    const prefix = isMembership ? "MEMB" : "COUR";
    const orderId = `NORTIS-${prefix}-${Date.now()}`;

    const res = await fetch(
      "https://app.sandbox.midtrans.com/snap/v1/transactions",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Basic ${btoa(MIDTRANS_SERVER_KEY + ":")}`,
        },
        body: JSON.stringify({
          transaction_details: {
            order_id: orderId,
            gross_amount: course.price,
          },
          customer_details: { email: user.email },
          item_details: [
            {
              id: isMembership
                ? course.plan_id.toString()
                : course.course_id.toString(),
              price: course.price,
              quantity: 1,
              name: course.title.substring(0, 50),
              category: isMembership ? "Membership" : "Course",
            },
          ],
        }),
      },
    );

    const data = await res.json();
    if (!res.ok)
      return c.json(
        { error: data.error_messages?.[0] || "Midtrans Error" },
        400,
      );

    return c.json({ token: data.token, orderId });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get("/status/:orderId", async (c) => {
  const orderId = c.req.param("orderId");
  const MIDTRANS_SERVER_KEY = Deno.env.get(
    "MIDTRANS_SERVER_KEY",
  );
  const res = await fetch(
    `https://api.sandbox.midtrans.com/v2/${orderId}/status`,
    {
      headers: {
        Authorization: `Basic ${btoa(MIDTRANS_SERVER_KEY + ":")}`,
      },
    },
  );
  return c.json(await res.json());
});

Deno.serve(app.fetch);