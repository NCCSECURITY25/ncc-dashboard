module.exports = {
  root: true,
  env: {
    es6: true,
    node: true,
  },
  extends: [
    "eslint:recommended",
    "google",
  ],
  rules: {
    "quotes": ["error", "double"],
    "max-len": "off", // Pinapayagan na ang mahahabang linya
    "new-cap": ["error", { "capIsNew": false }], // Pinapayagan ang `new twilio()`
  },
  parserOptions: {
    "ecmaVersion": 2020,
  },
};
