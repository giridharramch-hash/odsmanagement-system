const multer=require('multer');
const sharp=require('sharp');
const {fail}=require('../utils/validation');
const allowed={'image/png':['png'],'image/jpeg':['jpg','jpeg']};
const upload=multer({
  storage:multer.memoryStorage(),
  limits:{fileSize:500*1024,files:1,fields:9,fieldSize:8000,parts:10},
  fileFilter(req,file,cb){
    const ext=file.originalname.split('.').pop().toLowerCase();
    if(!allowed[file.mimetype]?.includes(ext))return cb(Object.assign(new Error('Only JPG, JPEG and PNG images are accepted.'),{status:400}));
    cb(null,true);
  }
}).single('certificate');
async function normalizeCertificate(file) {
  if(!file||!file.buffer.length)fail('Upload a certificate.');
  if(file.buffer.length>500*1024)fail('Certificate exceeds 500 KB.',413);
  try {
    const image=sharp(file.buffer,{limitInputPixels:16_000_000,failOn:'error'});
    const meta=await image.metadata();
    const mime = file.mimetype==='image/png'?'png':'jpeg';
    if(meta.format!==mime || (meta.pages||1)!==1)fail('Invalid certificate image.');
    const format=mime==='png'?'png':'jpg';
    // Decode and re-encode to strip metadata and non-image payloads.
    const result=await image.rotate().resize({width:2200,height:2200,fit:'inside',withoutEnlargement:true}).toFormat(mime).toBuffer();
    return {buffer:result,format};
  } catch(e) { if(e.status)throw e; fail('Certificate is not a readable JPG or PNG image.'); }
}
module.exports={upload,normalizeCertificate};
