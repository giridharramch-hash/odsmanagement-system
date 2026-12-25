const multer=require('multer');
module.exports=(err,req,res,next)=>{
  if(res.headersSent)return next(err);
  if(err.type==='entity.parse.failed')return res.status(400).json({message:'Invalid JSON request.'});
  if(err instanceof multer.MulterError)return res.status(err.code==='LIMIT_FILE_SIZE'?413:400).json({message:err.code==='LIMIT_FILE_SIZE'?'Certificate exceeds 500 KB.':'Invalid upload.'});
  if(err.name==='ValidationError'||err.name==='CastError')return res.status(400).json({message:'Invalid application data.'});
  const status=Number.isInteger(err.status)&&err.status>=400&&err.status<500?err.status:500;
  if(status===500)console.error('Request failed:',err.name||'Error',err.code||'');
  res.status(status).json({message:status===500?'Server could not complete the request. Please retry.':err.message});
};
