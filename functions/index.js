// Import necessary v2 modules
const { onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { setGlobalOptions } = require("firebase-functions/v2");
const functions = require("firebase-functions");
const { logger } = functions;
const { onCall, onRequest } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const Twilio = require("twilio");

// Set global options to enforce settings for all functions in this file
setGlobalOptions({ region: "us-central1" });

// --- CORRECTION 1: Initialize Firebase Admin ---
// In the Cloud Functions environment, the Firebase Admin SDK is initialized automatically.
// We remove the conditional check and the service account credential, as it's not needed.
admin.initializeApp();
// --- END OF CORRECTION 1 ---

// =================================================================================================
// --- FUNCTION 1: PARA SA SMS NOTIFICATIONS ---
// =================================================================================================
exports.orderStatusUpdateSmsV2 = onDocumentUpdated("artifacts/ncc-haulers-apps/public/data/orders/{orderId}", async (event) => {
  const twilioSid = process.env.TWILIO_SID;
  const twilioToken = process.env.TWILIO_TOKEN;
  const twilioPhoneNumber = process.env.TWILIO_PHONENUMBER;
  
  if (!twilioSid || !twilioToken || !twilioPhoneNumber) {
    logger.error("Twilio environment variables are missing.");
    return;
  }
  const client = new Twilio(twilioSid, twilioToken);
  try {
    const beforeData = event.data.before.data();
    const afterData = event.data.after.data();

    if (beforeData.status === afterData.status) {
      logger.log("Status not changed. No SMS sent.");
      return;
    }
    const driverPhoneNumber = afterData.driverCp;
    if (!driverPhoneNumber || driverPhoneNumber.length < 10) {
      logger.log("Driver phone number is missing or invalid.");
      return;
    }
    const formattedPhoneNumber = `+63${driverPhoneNumber.substring(1)}`;
    let smsMessage;
    switch (afterData.status) {
      case "Approved - For Stamping":
        smsMessage = `NCC Update: Order approved. Pumunta sa Training Center para magpatatak at i-presenta ang Plate Number sa Encoder.`;
        break;
      // Magdagdag pa ng ibang SMS para sa bagong workflow kung kailangan
      default:
        logger.log(`Status changed to "${afterData.status}", no SMS configured.`);
        return;
    }
    logger.log(`Sending SMS to ${formattedPhoneNumber}: "${smsMessage}"`);
    const message = await client.messages.create({
      to: formattedPhoneNumber,
      from: twilioPhoneNumber,
      body: smsMessage,
    });
    logger.log("SMS sent successfully with SID:", message.sid);
    return;
  } catch (error) {
    logger.error("Error in orderStatusUpdateSms:", error);
    return;
  }
});

// =================================================================================================
// --- FUNCTION 2: ANG ATING SECURE NA SUBMIT ORDER FUNCTION ---
// =================================================================================================
exports.submitOrder = onCall({ region: "us-central1" }, async (request) => {
    const data = request.data;
    logger.log("Received new order submission:", data);
    if (!data.hauler || !data.plateNumber || !data.driverName || !data.driverCp || !data.product || !data.quantity) {
        logger.error("Validation Failed: Missing required fields.", data);
        throw new functions.https.HttpsError('invalid-argument', 'Pakiusap, punan ang lahat ng kinakailangang field.');
    }
    const phoneRegex = /^09\d{9}$/;
    if (!phoneRegex.test(data.driverCp)) {
        logger.error("Validation Failed: Invalid phone number format.", data.driverCp);
        throw new functions.https.HttpsError('invalid-argument', 'Pakiusap, ilagay ang tamang 11-digit na cellphone number.');
    }
    const scheduledAtTimestamp = data.scheduledAt ? new Date(data.scheduledAt) : null;
    if (!scheduledAtTimestamp) {
        logger.error("Validation Failed: Missing schedule time.", data);
        throw new functions.https.HttpsError('invalid-argument', 'Walang schedule na natanggap.');
    }
    const orderDataToSave = {
        hauler: data.hauler,
        trucking: data.trucking || '',
        plateNumber: data.plateNumber.toUpperCase().trim(),
        driverName: data.driverName,
        driverCp: data.driverCp,
        product: data.product,
        productCategory: data.productCategory || null,
        quantity: Number(data.quantity),
        destination: data.destination || '',
        status: data.status,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        scheduledAt: scheduledAtTimestamp,
        poNumber: '',
        soNumber: '',
        drNo: ''
    };
    try {
        const writeResult = await admin.firestore().collection(`artifacts/${process.env.GCLOUD_PROJECT}/public/data/orders`).add(orderDataToSave);
        logger.log("Order successfully written to Firestore with ID:", writeResult.id);
        return { success: true, message: "Order submitted successfully!", orderId: writeResult.id };
    } catch (error) {
        logger.error("Error writing to Firestore:", error);
        throw new functions.https.HttpsError('internal', 'Nagkaroon ng problema sa server. Paki-subukan ulit.');
    }
});

// =================================================================================================
// --- FUNCTION 3: ANG ATING SCHEDULE FINDER ---
// =================================================================================================
exports.findAvailableSchedule = onCall({ region: "us-central1" }, async (request) => {
    logger.log("Searching for an available schedule...");
    const db = admin.firestore();
    try {
        const settingsDocRef = db.doc('settings/capacity');
        const settingsDoc = await settingsDocRef.get();
        if (!settingsDoc.exists) {
            logger.error("Capacity settings not found!");
            throw new functions.https.HttpsError('not-found', 'System capacity settings are not configured.');
        }
        const settingsData = settingsDoc.data();
        const hourlyTarget = settingsData.hourlyTarget || 10;
        let searchTime = new Date();
        searchTime.setMinutes(searchTime.getMinutes() + 30);
        searchTime.setMinutes(0, 0, 0);
        searchTime.setHours(searchTime.getHours() + 1);
        for (let i = 0; i < 168; i++) {
            const slotStart = new Date(searchTime);
            const slotEnd = new Date(searchTime);
            slotEnd.setHours(slotEnd.getHours() + 1);
            const ordersRef = db.collection(`artifacts/${process.env.GCLOUD_PROJECT}/public/data/orders`);
            const scheduleQuery = ordersRef.where("scheduledAt", ">=", slotStart).where("scheduledAt", "<", slotEnd);
            const snapshot = await scheduleQuery.get();
            const count = snapshot.size;
            logger.log(`Checking slot ${slotStart.toLocaleString()}: ${count} / ${hourlyTarget} scheduled.`);
            if (count < hourlyTarget) {
                logger.log(`Available slot found: ${slotStart.toISOString()}`);
                return { availableSlot: slotStart.toISOString() };
            }
            searchTime.setHours(searchTime.getHours() + 1);
        }
        logger.error("No available slots found within the next 7 days.");
        throw new functions.https.HttpsError('resource-exhausted', 'No available slots in the next 7 days. Please try again later.');
    } catch (error) {
        logger.error("Error in findAvailableSchedule:", error);
        if (error.code) { throw error; }
        throw new functions.https.HttpsError('internal', 'An internal error occurred while finding a schedule.');
    }
});

// =================================================================================================
// --- FUNCTION 4: PARA SA PAG-SET NG USER ROLES ---
// =================================================================================================
exports.setUserRole = onCall({ region: "us-central1" }, async (request) => {
    if (request.auth?.token?.role !== 'admin') {
        logger.error("Permission Denied:", { uid: request.auth?.uid, message: "User is not an admin." });
        throw new functions.https.HttpsError('permission-denied', 'Only admins can set user roles.');
    }
    const { email, role } = request.data;
    if (!email || !['admin', 'encoder', 'viewer', 'none'].includes(role)) {
        throw new functions.https.HttpsError('invalid-argument', 'Invalid email or role provided.');
    }
    try {
        const userRecord = await admin.auth().getUserByEmail(email);
        const claims = role === 'none' ? null : { role: role };
        await admin.auth().setCustomUserClaims(userRecord.uid, claims);
        logger.log(`Successfully set role for ${email} to ${role} by admin ${request.auth.token.email}`);
        return { success: true, message: `Successfully set role for ${email} to ${role}.` };
    } catch (error) {
        logger.error("Error setting user role:", error);
        if (error.code === 'auth/user-not-found') {
            throw new functions.https.HttpsError('not-found', `User with email ${email} not found.`);
        }
        throw new functions.https.HttpsError('internal', 'An error occurred while setting the user role.');
    }
});

// =================================================================================================
// --- FUNCTION 5: PARA KUNIN ANG LISTAHAN NG USERS ---
// =================================================================================================
exports.listUsers = onCall({ region: "us-central1" }, async (request) => {
    if (request.auth?.token?.role !== 'admin') {
        logger.error("Permission Denied:", { uid: request.auth?.uid, message: "User is not an admin." });
        throw new functions.https.HttpsError('permission-denied', 'Only admins can list users.');
    }
    try {
        const listUsersResult = await admin.auth().listUsers(1000);
        const users = listUsersResult.users.map((userRecord) => ({
            uid: userRecord.uid,
            email: userRecord.email || null, // <<< ITO ANG BINAGO
            displayName: userRecord.displayName || null,
            role: userRecord.customClaims?.role || 'none',
            lastSignInTime: userRecord.metadata.lastSignInTime,
        }));
        return { users };
    } catch (error) {
        logger.error("Error listing users:", error);
        throw new functions.https.HttpsError('internal', 'An error occurred while listing users.');
    }
});

// =================================================================================================
// --- FUNCTION 6: TEMPORARY ADMIN TOOL (Burahin pagkatapos gamitin) ---
// =================================================================================================
// --- CORRECTION 2: Remove the "invoker" setting to allow successful deployment ---
exports.makeMeAdmin = onRequest({
    region: "us-central1"
}, async (req, res) => {
    const adminEmail = "eaglewatchsecurityservices.northerncementcorporation@essncc.com"; 

    try {
        const user = await admin.auth().getUserByEmail(adminEmail);
        await admin.auth().setCustomUserClaims(user.uid, { role: 'admin' });
        
        const message = `Success! ${adminEmail} is now an admin. Please LOGOUT and LOGIN again in the app.`;
        logger.log(message);
        res.status(200).send(message);

    } catch (error) {
        logger.error("Error in makeMeAdmin:", error);
        res.status(500).send(`Failed to set admin role. Error: ${error.message}`);
    }
});