const express = require("express");
const User = require("../db/userModel");
const router = express.Router();

router.get("/setup", async (request, response) => {
  try {
    const users = await User.find({}); 
    for (let user of users) {
      user.login_name = user.last_name.toLowerCase(); 
      await user.save();
    }
    response.status(200).send("🎉 Đã cập nhật xong login_name cho tất cả User! Bạn có thể về React để test.");
  } catch (error) {
    response.status(500).send("Lỗi: " + error.message);
  }
});

// API ĐĂNG NHẬP (Đã nâng cấp thêm password)
router.post("/login", async (request, response) => {
  // Lấy thêm password từ request
  const { login_name, password } = request.body; 
  try {
    const user = await User.findOne({ login_name: login_name, password: password });
    if (!user) {
      return response.status(400).json({ message: "Sai tên đăng nhập hoặc mật khẩu" });
    }
    
    request.session.userId = user._id;
    request.session.firstName = user.first_name;
    
    response.status(200).json({ 
      _id: user._id, 
      first_name: user.first_name, 
      last_name: user.last_name 
    });
  } catch (error) {
    response.status(500).json({ message: "Internal Server Error" });
  }
});

router.post("/logout", (request, response) => {
  if (!request.session.userId) {
    return response.status(400).json({ message: "Bạn chưa đăng nhập" });
  }
  request.session.destroy((err) => {
    if (err) return response.status(500).json({ message: "Lỗi khi đăng xuất" });
    response.status(200).send();
  });
});

module.exports = router;