const router=require('express').Router();
const {rateLimit}=require('express-rate-limit');
const {upload}=require('../middleware/uploadMiddleware');
const {mutationGuard,requireStudent}=require('../middleware/authMiddleware');
const c=require('../controllers/applicationController');
router.post('/',rateLimit({windowMs:15*60*1000,limit:12,standardHeaders:'draft-7',legacyHeaders:false,message:{message:'Too many submissions. Try later.'}}),mutationGuard,requireStudent,upload,c.submit);
router.get('/track/:applicationId',rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:'draft-7',legacyHeaders:false,message:{message:'Too many tracking requests. Try later.'}}),requireStudent,c.track);
module.exports=router;
