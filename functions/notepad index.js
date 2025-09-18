const functions = require("firebase-functions");
const admin = require("firebase-admin");
const Twilio = require("twilio");

// Initialize admin only if not already initialized
if (!admin.apps.length) {
  admin.initializeApp();
}

exports.orderStatusUpdateSms = functions.firestore
    .document("artifacts/ncc-haulers-apps/public/data/orders/{orderId}")
    .onUpdate(async (change, context) => {
      try {
        // Get Twilio config
        const config = functions.config();
        if (!config.twilio || !config.twilio.sid || !config.twilio.token || !config.twilio.phonenumber) {
          functions.logger.error("Twilio configuration is missing");
          return null;
        }

        const client = new Twilio(config.twilio.sid, config.twilio.token);
        
        const beforeData = change.before.data();
        const afterData = change.after.data();

        // Check if status actually changed
        if (beforeData.status === afterData.status) {
          functions.logger.log("Status not changed. No SMS sent.");
          return null;
        }

        // Validate driver phone number
        const driverPhoneNumber = afterData.driverCp;
        if (!driverPhoneNumber || driverPhoneNumber.length < 10) {
          functions.logger.log("Driver phone number is missing or invalid.");
          return null;
        }

        // Format Philippine phone number
        const formattedPhoneNumber = `+63${driverPhoneNumber.substring(1)}`;

        // Determine SMS message based on status
        let smsMessage;
        switch (afterData.status) {
          case "Order Approved":
            smsMessage = `NCC Update: Ang inyong order para sa ${afterData.quantity || 'N/A'} bags ay APPROVED na. Maaari na pong magtungo sa NCC Plant at mag-antay ng queue number.`;
            break;
          case "In Queue":
            smsMessage = `NCC Update: Nasa pila na po kayo. Ang inyong queue number ay ${afterData.queuePosition || "ibibigay pa"}. Manatili po sa Haulers Parking Area.`;
            break;
          case "Prepare for Weigh-in":
            smsMessage = "NCC Update: Kayo na po ang susunod! Maghanda para pumunta sa weighing scale area.";
            break;
          case "Cleared for Entry":
            smsMessage = "NCC Update: Clear na po kayo para pumasok. Magtungo na po sa Packhouse.";
            break;
          case "Order Completed":
            smsMessage = "NCC Update: Kumpleto na po ang inyong order. Maaari na pong lumabas ng planta. Maraming salamat!";
            break;
          default:
            functions.logger.log(`Status changed to "${afterData.status}", no SMS configured.`);
            return null;
        }

        functions.logger.log(`Sending SMS to ${formattedPhoneNumber}: "${smsMessage}"`);

        // Send SMS via Twilio
        const message = await client.messages.create({
          to: formattedPhoneNumber,
          from: config.twilio.phonenumber,
          body: smsMessage,
        });
        
        functions.logger.log("SMS sent successfully with SID:", message.sid);
        return {success: true, sid: message.sid};
        
      } catch (error) {
        functions.logger.error("Error in orderStatusUpdateSms:", error);
        return {success: false, error: error.message};
      }
    });
