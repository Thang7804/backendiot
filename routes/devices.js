const express = require('express');
const Device = require('../models/Device');
const Telemetry = require('../models/Telemetry');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// List devices
router.get('/', protect, async (req, res) => {
  try {
    const query = req.user.role === 'admin'
      ? {}
      : { deviceId: { $in: req.user.devices || [] } };

    const devices = await Device.find(query).sort({ lastSeen: -1 });

    res.json({
      success: true,
      count: devices.length,
      data: devices
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get device detail
router.get('/:deviceId', protect, async (req, res) => {
  try {
    const { deviceId } = req.params;

    if (req.user.role !== 'admin' && !(req.user.devices || []).includes(deviceId)) {
      return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });
    }

    const device = await Device.findOne({ deviceId });
    if (!device) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy device' });
    }

    const latestTelemetry = await Telemetry.findOne({ deviceId }).sort({ timestamp: -1 });

    res.json({
      success: true,
      data: { device, latestTelemetry }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create device
router.post('/', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Chỉ admin mới tạo được device' });
    }

    const device = await Device.create(req.body);
    res.status(201).json({ success: true, data: device });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update device
router.put('/:deviceId', protect, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { name, location, thresholds } = req.body;

    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Chỉ admin mới cập nhật được device' });
    }

    const device = await Device.findOne({ deviceId });
    if (!device) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy device' });
    }

    if (name) device.name = name;
    if (location) device.location = location;
    if (thresholds) {
      device.thresholds = {
        ...device.thresholds.toObject(),
        ...thresholds
      };
    }

    await device.save();

    res.json({
      success: true,
      message: 'Cập nhật device thành công',
      data: device
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete device
router.delete('/:deviceId', protect, async (req, res) => {
  try {
    const { deviceId } = req.params;

    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Chỉ admin mới xóa được device' });
    }

    const device = await Device.findOneAndDelete({ deviceId });
    if (!device) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy device' });
    }

    await Telemetry.deleteMany({ deviceId });

    res.json({
      success: true,
      message: 'Xóa device thành công'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Assign device to user
router.post('/:deviceId/assign', protect, async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { userId } = req.body;

    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Chỉ admin mới gán device được' });
    }

    const device = await Device.findOne({ deviceId });
    if (!device) {
      return res.status(404).json({ success: false, message: 'Device không tồn tại' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User không tồn tại' });
    }

    if (!user.devices.includes(deviceId)) {
      user.devices.push(deviceId);
      await user.save();
    }

    res.json({
      success: true,
      message: `Đã gán ${deviceId} cho ${user.email}`,
      data: user
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Unassign device from user
router.delete('/:deviceId/assign/:userId', protect, async (req, res) => {
  try {
    const { deviceId, userId } = req.params;

    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Chỉ admin mới hủy gán được' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User không tồn tại' });
    }

    user.devices = (user.devices || []).filter(d => d !== deviceId);
    await user.save();

    res.json({
      success: true,
      message: `Đã hủy gán ${deviceId} khỏi ${user.email}`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
