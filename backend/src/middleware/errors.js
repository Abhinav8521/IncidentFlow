export const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
export function fail(status,message){throw Object.assign(new Error(message),{status});}
export function errors(err,req,res,next){const status=err.status||(err.code===11000?409:['ValidationError','CastError'].includes(err.name)?400:500);if(status===500)console.error(err);res.status(status).json({message:status===500?'Internal server error':err.code===11000?'Duplicate record':err.message});}
