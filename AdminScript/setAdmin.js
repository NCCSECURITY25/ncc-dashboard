const admin = require('firebase-admin');

// Ito ay awtomatikong hahanapin ang key file sa parehong folder
const serviceAccount = require('./service-account-key.json');

// Ang email na gagawing admin
const userEmail = 'eaglewatchsecurityservices.northerncementcorporation@essncc.com';

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

console.log(`Attempting to make ${userEmail} an admin...`);

admin.auth().getUserByEmail(userEmail)
  .then((user) => {
    // ITO ANG BINAGO: Ang 'admin: true' ay ginawang 'role: "admin"'
    // para tumugma sa inaasahan ng Cloud Functions.
    return admin.auth().setCustomUserClaims(user.uid, { role: "admin" });
  })
  .then(() => {
    console.log(`✅ Success! The user ${userEmail} has been granted admin privileges.`);
    console.log('IMPORTANT: The user must log out and log back in for the changes to take effect.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ An error occurred:', error.message);
    process.exit(1);
  });