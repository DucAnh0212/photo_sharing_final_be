const express = require("express");
const User = require("../db/userModel");
// 1. IMPORT THÊM BẢNG PHOTO ĐỂ ĐẾM SỐ LƯỢNG
const Photo = require("../db/photoModel");
const mongoose = require("mongoose");
const router = express.Router();

router.post("/", async (request, response) => {
  const {
    login_name,
    password,
    first_name,
    last_name,
    location,
    description,
    occupation,
  } = request.body;

  if (!login_name || !password || !first_name || !last_name) {
    return response
      .status(400)
      .send(
        "First name, Last name, Login name và Password không được để trống"
      );
  }

  try {
    const existingUser = await User.findOne({ login_name: login_name });
    if (existingUser) {
      return response
        .status(400)
        .send("Tên đăng nhập đã tồn tại, vui lòng chọn tên khác");
    }
    const newUser = new User({
      login_name,
      password,
      first_name,
      last_name,
      location,
      description,
      occupation,
    });
    await newUser.save();

    response
      .status(200)
      .json({ login_name: newUser.login_name, _id: newUser._id });
  } catch (error) {
    console.error("Lỗi đăng ký:", error);
    response.status(400).send("Lỗi hệ thống khi đăng ký");
  }
});

router.get("/list", async (request, response) => {
  try {
    const users = await User.find({}).select("_id first_name last_name");
    const photos = await Photo.find({});
    const usersWithCounts = users.map((user) => {
      let photo_count = 0;
      let comment_count = 0;

      photos.forEach((photo) => {
        if (photo.user_id.toString() === user._id.toString()) {
          photo_count++;
        }

        photo.comments.forEach((comment) => {
          if (comment.user_id.toString() === user._id.toString()) {
            comment_count++;
          }
        });
      });

      return {
        ...user.toObject(),
        photo_count,
        comment_count,
      };
    });

    response.status(200).json(usersWithCounts);
  } catch (error) {
    console.error("Lỗi khi lấy danh sách user:", error);
    response.status(500).json({ message: "Internal Server Error" });
  }
});

router.get("/:id", async (request, response) => {
  const userId = request.params.id;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return response.status(400).json({ message: "ID người dùng không hợp lệ" });
  }

  try {
    const user = await User.findById(userId).select(
      "_id first_name last_name location description occupation"
    );
    if (!user) {
      return response
        .status(400)
        .json({ message: "Không tìm thấy thông tin người dùng" });
    }

    response.status(200).json(user);
  } catch (error) {
    console.error("Lỗi khi lấy chi tiết user:", error);
    response.status(500).json({ message: "Internal Server Error" });
  }
});

module.exports = router;
