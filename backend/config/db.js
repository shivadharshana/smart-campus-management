const dns = require("dns");
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI?.trim();
    if (!mongoUri) {
      throw new Error("MONGO_URI is missing in backend/.env");
    }

    // On some Windows/IPv6 network setups, Node's c-ares resolver falls back to
    // 127.0.0.1 where no local DNS service runs, causing querySrv ECONNREFUSED.
    const dnsServers = dns.getServers();
    if (
      dnsServers.length === 1 &&
      (dnsServers[0] === "127.0.0.1" || dnsServers[0] === "::1")
    ) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    }

    await mongoose.connect(mongoUri, {
      dbName: "smart_campus",
      serverSelectionTimeoutMS: 10000,
    });

    console.log("MongoDB Atlas connected successfully!");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
