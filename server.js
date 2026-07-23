require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./app");

const PORT = process.env.PORT || 3000;
const DATABASE = process.env.DATABASE;

mongoose
  .connect(DATABASE)
  .then(() => {
    console.log("✅connection to DB successful");
    app.listen(PORT, () => {
      console.log(`🚀Server run on  ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("❌Error:", error.message);
  });
