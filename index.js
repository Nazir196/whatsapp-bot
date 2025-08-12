import express from "express";
import bodyParser from "body-parser";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

// Seller/Admin WhatsApp number in full international format
const adminNumber = "whatsapp:+923218674831"; // Replace with actual seller number

const app = express();
app.use(bodyParser.json());

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

// Centralized price list
const servicePrices = {
  "netflix": "$10/month",
  "amazon prime": "$6/month",
  "youtube premium": "$8/month",
  "iptv": "$15/month",
  "nordvpn": "$5/month",
  "all vpns": "$7/month",
  "chatgpt pro": "$20/month",
  "canva pro": "$12/month"
};

// Send message helper
async function sendMessage(phoneNumber, message) {
  try {
    await axios.post(
      `https://graph.facebook.com/v20.0/${process.env.PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: phoneNumber,
        text: { body: message }
      },
      {
        headers: {
          Authorization: `Bearer ${WHATSAPP_TOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );
  } catch (error) {
    console.error("Error sending message:", error?.response?.data || error.message);
  }
}

// Webhook verification
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode && token) {
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      console.log("Webhook verified");
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  }
});

// Webhook receiver
app.post("/webhook", async (req, res) => {
  const body = req.body;

  if (body.object) {
    const entry = body.entry?.[0];
    const changes = entry?.changes?.[0];
    const messages = changes?.value?.messages;

    if (messages && messages[0]) {
      const phoneNumber = messages[0].from;
      const msg_body = messages[0].text?.body?.trim().toLowerCase();
      let reply = "";

      // Services menu
      if (msg_body.includes("services")) {
        reply =
"📋 *Our Subscription Categories*\n\n" +
"1️⃣ *OTT Subscriptions* 🎬\n" +
"   - IPTV\n" +
"   - Netflix\n" +
"   - Amazon Prime\n" +
"   - YouTube Premium\n\n" +
"2️⃣ *VPNs* 🔒\n" +
"   - NordVPN\n" +
"   - All VPNs\n\n" +
"3️⃣ *Other Services* 💼\n" +
"   - ChatGPT Pro\n" +
"   - Canva Pro\n\n" +
"💬 _Type the service name to see its price._\n\n" +
"💬 Type 'HUMAN' anytime to talk to our team.";
      }



      // Price lookup
      else if (servicePrices[msg_body]) {
        reply = `The price for ${msg_body.toUpperCase()} is ${servicePrices[msg_body]}.\n\nIf you want payment details, type 'payment'.\n\n💬 Type 'HUMAN' anytime to talk to our team.`;
      }


else if (msg_body.startsWith("payment done -")) {
    const serviceName = msg_body.replace("payment done -", "").trim();
    const customerName = messages[0]?.profile?.name || "Unknown";

    // Reply to customer first
    const customerReply = `✅ Thank you for your payment for *${serviceName}*!\n\n📦 Our team will verify and send your account details shortly.\n\n💬 Type 'HUMAN' anytime to talk to our team.`;
    await sendMessage(phoneNumber, customerReply);

    // Notify admin/seller
    const adminMessage =
        `📢 *New Payment Confirmation!*\n\n` +
        `👤 Name: ${customerName}\n` +
        `📱 Number: ${phoneNumber}\n` +
        `🛒 Service: ${serviceName}\n` +
        `💬 Message: ${msg_body}\n\n` +
        `💡 Please verify payment and deliver the account.`;

    await sendMessage(adminNumber, adminMessage);

    return res.sendStatus(200); // Prevents sending extra default reply
}


     else if (msg_body.includes("payment")) {
    reply = "💰 Please send payment to:\nBank: XYZ Bank\nAccount: 123456789\nUPI: yourupi@bank\n\n📸 After payment, share a screenshot here and type:\n\n*payment done - [service name]*\n\nExample: payment done - Netflix\n\n💬 Type 'HUMAN' anytime to talk to our team.";
}

      // Human handover
      else if (msg_body.includes("human")) {
        reply = "Sure 👍, I’ve notified our team. Someone will reply to you shortly.";
      }
      // Default welcome
      else {
        reply = "Hi! 👋\n\nType the service/subscription name you want to check, or type 'services' to see all available options.\n\n💬 Type 'HUMAN' anytime to talk to our team.";
      }

      await sendMessage(phoneNumber, reply);
    }
    res.sendStatus(200);
  } else {
    res.sendStatus(404);
  }
});

app.listen(3000, () => {
  console.log("Bot is running on port 3000");
});
