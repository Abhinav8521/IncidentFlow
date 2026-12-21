import mongoose from 'mongoose';
import {statuses,priorities,categories} from '../services/workflow.js';
const ref={type:mongoose.Schema.Types.ObjectId,ref:'User'};
const schema=new mongoose.Schema({title:{type:String,required:true,maxlength:120},description:{type:String,required:true,maxlength:4000},category:{type:String,enum:categories,required:true},priority:{type:String,enum:priorities,required:true},status:{type:String,enum:statuses,default:'OPEN'},reportedBy:{...ref,required:true},assignedTo:{...ref,default:null},resolutionNotes:{type:String,default:''},resolvedAt:Date,closedAt:Date,comments:[{author:ref,message:String,createdAt:{type:Date,default:Date.now}}],activity:[{actor:ref,action:String,createdAt:{type:Date,default:Date.now}}]},{timestamps:true});
schema.index({reportedBy:1,createdAt:-1});schema.index({assignedTo:1,status:1});
export default mongoose.model('Incident',schema);
