import nodemailer from "nodemailer";
import "dotenv/config";

export const mailVerfied = async (token, email) => {
  try {
    const transport = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS, // ✅ App password here
      },
    });

    const mailOptions = {
      from: process.env.MAIL_USER,
      to: email,
      subject: "Email Verification",
      html: `
        <h2>Email Verification</h2>
        <p>Hi there 👋</p>
        <p>You registered successfully. Please verify your email by clicking below:</p>
        
        <a href="http://localhost:5173/verify/${token}"
           style="padding:10px 15px;
                  background:blue;
                  color:white;
                  text-decoration:none;
                  border-radius:5px;">
          Verify Email
        </a>

        <p>Thanks,<br/>Team</p>
      `,
    };

    const info = await transport.sendMail(mailOptions);

    console.log("✅ Email sent successfully:");
  } catch (error) {
    console.log("❌ Email sending failed:", error.message);
  }
};
