import jwt from 'jsonwebtoken';
import User from '../models/User.js';
export async function auth(req,res,next){try{const token=req.headers.authorization?.split(' ')[1];if(!token)throw Error();const payload=jwt.verify(token,process.env.JWT_SECRET);req.user=await User.findById(payload.sub);if(!req.user)throw Error();next();}catch{res.status(401).json({message:'Authentication required'});}}
export const role=(...roles)=>(req,res,next)=>roles.includes(req.user.role)?next():res.status(403).json({message:'Forbidden'});
