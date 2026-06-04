const express = require('express');
const router  = express.Router();
const { protect }  = require('../middleware/authMiddleware');
const upload       = require('../middleware/uploadMiddleware');
const { uploadList, getLists, getList, deleteList } = require('../controllers/listController');

router.use(protect);

router.route('/')
  .get(getLists)
  .post(upload.single('file'), uploadList);

router.route('/:id')
  .get(getList)
  .delete(deleteList);

module.exports = router;
