"use strict";
import { Router } from "express";
import { register } from "../controllers/UserController.js";


const UserRoute = Router();
UserRoute.post("/register",register)
// UserRoute.post("/verify-otp");



export default UserRoute;