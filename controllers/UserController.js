import bcrypt from "bcrypt";
import prisma from "../prismaClient.js";
import { sendOtpMail } from "../utils/mailer.js";


// ================= REGISTER =================
// Temporary store (in memory)
const pendingUsers = new Map();

export const register = async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    // Check if already registered
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = Date.now() + 10 * 60 * 1000; // 10 min

    // Store temporarily (NOT in DB)
    pendingUsers.set(email, {
      name,
      email,
      password: hashedPassword,
      otp,
      otpExpiry,
    });

    await sendOtpMail(email, otp);

    return res.status(200).json({
      message: "OTP sent to email. Please verify to complete registration.",
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};


export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const pendingUser = pendingUsers.get(email);

    if (!pendingUser) {
      return res.status(400).json({ message: "No pending registration found" });
    }

    if (pendingUser.otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (pendingUser.otpExpiry < Date.now()) {
      pendingUsers.delete(email);
      return res.status(400).json({ message: "OTP expired" });
    }

    // Create user in DB NOW (after verification)
    await prisma.user.create({
      data: {
        name: pendingUser.name,
        email: pendingUser.email,
        password: pendingUser.password,
        isVerified: true,
      },
    });

    // Remove from temp store
    pendingUsers.delete(email);

    return res.status(200).json({
      message: "Registration successful. Account verified!",
    });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
