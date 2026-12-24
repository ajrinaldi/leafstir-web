import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const ADMIN_EMAIL = "trinaldi2354@gmail.com";

serve(async (req) => {
  try {
    const payload = await req.json();
    const record = payload.record ?? payload;

    // Only alert on pending merchant-created restaurants
    if (record.verification_status !== "pending") {
      return new Response(JSON.stringify({ skipped: true }), { status: 200 });
    }

    const name = record.name ?? "Unnamed Restaurant";
    const address = [record.address, record.city, record.state]
      .filter(Boolean)
      .join(", ");
    const phone = record.phone ?? "Not provided";
    const website = record.website ?? "None";
    const ownerId = record.owner_id ?? record.owner_user_id ?? "Unknown";

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "FareStir <notifications@farestir.com>",
        to: [ADMIN_EMAIL],
        subject: `New Restaurant Pending Approval: ${name}`,
        html: `
          <h2>New Restaurant Submitted</h2>
          <p>A merchant has submitted a new restaurant for approval on FareStir.</p>
          <ul>
            <li><strong>Name:</strong> ${name}</li>
            <li><strong>Location:</strong> ${address}</li>
            <li><strong>Phone:</strong> ${phone}</li>
            <li><strong>Website:</strong> ${website}</li>
            <li><strong>Owner ID:</strong> ${ownerId}</li>
            <li><strong>Status:</strong> ${record.verification_status}</li>
          </ul>
          <p><a href="https://farestir.com/admin.html">Review in FareStir Admin Portal</a></p>
        `,
      }),
    });

    const data = await res.json();
    return new Response(JSON.stringify(data), { status: res.ok ? 200 : 500 });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
