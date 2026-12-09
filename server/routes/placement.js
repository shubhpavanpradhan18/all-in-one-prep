const express = require('express');
const requireAuth = require('../middleware/auth');
const requireCurrentRole = require('../middleware/requireCurrentRole');
const c = require('../controllers/placementController');

const router = express.Router();
router.use(requireAuth, requireCurrentRole('placement_officer', 'admin'));

router.get('/batches', c.listBatches);
router.get('/overview', c.overview);
router.get('/students', c.listStudents);
router.get('/students.csv', c.exportCsv);
router.get('/students/:id', c.studentDetail);

router.get('/drives', c.listDrives);
router.post('/drives', c.createDrive);
router.put('/drives/:id', c.updateDrive);
router.delete('/drives/:id', c.deleteDrive);

router.get('/announcements', c.listAnnouncements);
router.post('/announcements', c.createAnnouncement);
router.put('/announcements/:id', c.updateAnnouncement);
router.delete('/announcements/:id', c.deleteAnnouncement);

module.exports = router;
