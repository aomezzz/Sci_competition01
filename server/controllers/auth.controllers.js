import db from "../model/index.js";
import authconfig from "../config/auth.config.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import path from "path";
import { sendVerificationEmail } from "../utils/email.js";
import VerificationToken from "../model/verificationtoken.model.js";

const User = db.User;

//signup
const signUp = async (req, res) => {
  const { type, name, email, password, school, phone} = req.body;
  try {
    // Check Validate required fields
    if(!email || !password || !name || !type) {
      return res.status(400).send({ message: "email, password, type and name are required!" });
    }
    
    // Validate user type
    const allowedTypes = ['admin', 'teacher', 'jude'];
    if (!allowedTypes.includes(type)) {
      return res.status(400).send({ message: "Invalid user type. Allowed types are: admin, teacher, jude." });
    }
    
    // Validate additional fields for teacher
    if (type === 'teacher' && (!school || !phone)) {
      return res.status(400).send({ message: "School and phone are required for teacher!" });
    }
    
    // Check for duplicate email
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).send({ message: "Email is already in use!" });
    }
    
    // Create user object
    const newUser = {
      username: email, // Using email as username since it's required
      name,
      email,
      password,
      type,
      isVerified: false,
    };
    
    if (type === 'teacher') {
      newUser.school = school;
      newUser.phone = phone;
    }
    
    // Create user in database
    const user = await User.create(newUser);

    // If user is teacher, create a verification token
    if (type === 'teacher') {
      try {
        const token = crypto.randomBytes(32).toString('hex');
        await db.VerificationToken.create({
          token,
          userId: user.id,
          expiredAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        });
        console.log("Verification token created: ", token);

        await sendVerificationEmail(user.email, token, user.name);
      } catch (error) {
        console.error("Error sending verification email: ", error);
      }
    }

    res.status(201).send({ 
      message: user.type === 'teacher' ? 
        "Teacher was registered successfully! Please check your email to verify" :
        "User was registered successfully!",
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        type: user.type,
        ...(user.type === 'teacher' && { isVerified: user.isVerified })
      }
    });
  } catch (error) {
    res.status(500).send({ message: error.message || "Something went wrong while creating the user" });
  }
};
//signin
const signIn = async (req, res) => {
  const { email, password } = req.body;
  try {
    // Check Validate required fields
    if(!email || !password) {
      return res.status(400).send({ message: "email and password are required!" });
    }
    
    // Find user by email
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).send({ message: "User not found!" });
    }
    
    if(user.type === 'teacher' && !user.isVerified){
      return res.status(403).send({ message: "please veirfy your email"});
    }

    // Check if password matches
    const isPasswordValid = user.password === password;
    if (!isPasswordValid) {
      return res.status(401).send({ message: "Invalid email or password!" });
    }
    
    // Generate JWT token
    const token = jwt.sign({ id: user.id, email: user.email, type: user.type }, authconfig.secret, {
      expiresIn: authconfig.jwtExpiration
    });
    const userData = { id: user.id, name: user.name, email: user.email, type: user.type };
    if(user.type === 'teacher'){
      userData.isVerified = user.isVerified;
      userData.school = user.school;
      userData.phone = user.phone;
    }
    res.status(200).send({ 
      message: "login successfully!",
      user: userData,
      accessToken: token,
    });
  } catch (error) {
    res.status(500).send({ message: error.message || "Something went wrong while signing in" });
  }
};
//verify email
const verifyEmail = async (req, res)  => {
  const { token } = req.params;
  if(!token){
    res.status(400).send({ message: "Token is missing" });
  }
  console.log("Verification token: ", token);
  try {
    const verificationToken = await db.VerificationToken.findOne({
      where:{ token },
    });
    if(!verificationToken){
      return res.status(404).send({ message: "Invalid verification token" });
    }

    //check if token is expired
    if(new Date() > verificationToken.expiredAt){
      await verificationToken.destroy();
      return res.status(400).send({ message: "verification token has expired"})
    }
    const user =await User.findByPk(verificationToken.userId);
    if(!user){
      return res.status(404).send({ message: "User not found" });
    }
    await user.update({ isverified: true });
    await verificationToken.destroy();
    // return web view
    const htmlPath = path.join(process.cwd(),"views", "verification-success.html");
    res.sendFile(htmlPath);

  } catch (error) {
    res.status(500).send({ message: error.message || "Some error occurred while verifying the user" });
  }
};

const authController = {
  signUp,
  signIn,
  verifyEmail
};

export default authController;