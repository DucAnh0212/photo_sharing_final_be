const express = require("express");
const mongoose = require("mongoose");
const Photo = require("../db/photoModel");
const User = require("../db/userModel");
const router = express.Router();

router.get("/photosOfUser/:id", async (request, response) => {
  const userId = request.params.id;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return response.status(400).json({ message: "ID người dùng không hợp lệ" });
  }
  try {
    const photos = await Photo.find({ user_id: userId })
      .select("_id user_id file_name date_time comments")
      .populate({
        path: "comments.user_id",
        model: User,
        select: "_id first_name last_name",
      });
    if (!photos) return response.status(200).json([]);

    const plainPhotos = JSON.parse(JSON.stringify(photos));
    const formattedPhotos = plainPhotos.map((photo) => {
      if (photo.comments) {
        photo.comments = photo.comments.map((comment) => {
          return {
            _id: comment._id,
            comment: comment.comment,
            date_time: comment.date_time,
            user: comment.user_id,
          };
        });
      }
      return photo;
    });
    response.status(200).json(formattedPhotos);
  } catch (error) {
    response.status(500).json({ message: "Internal Server Error" });
  }
});

router.post("/commentsOfPhoto/:photo_id", async (request, response) => {
  const photoId = request.params.photo_id;
  const { comment } = request.body;
  const userId = request.session.userId;

  if (!comment || comment.trim() === "")
    return response.status(400).json({ message: "Bình luận trống" });
  if (!mongoose.Types.ObjectId.isValid(photoId))
    return response.status(400).json({ message: "ID ảnh không hợp lệ" });

  try {
    const photo = await Photo.findById(photoId);
    if (!photo)
      return response.status(400).json({ message: "Không tìm thấy ảnh" });

    photo.comments.push({ comment, user_id: userId, date_time: new Date() });
    await photo.save();
    response.status(200).json({ message: "Thêm bình luận thành công" });
  } catch (error) {
    response.status(500).json({ message: "Internal Server Error" });
  }
});

const multer = require("multer");
const upload = multer({ dest: "images/" });
router.post(
  "/new",
  upload.single("uploadedphoto"),
  async (request, response) => {
    const userId = request.session.userId;
    if (!userId)
      return response.status(401).json({ message: "Vui lòng đăng nhập" });
    if (!request.file)
      return response.status(400).json({ message: "Không có file" });

    try {
      const newPhoto = new Photo({
        file_name: request.file.filename,
        user_id: userId,
        date_time: new Date(),
        comments: [],
      });
      await newPhoto.save();
      response.status(200).json({ message: "Tải ảnh lên thành công!" });
    } catch (err) {
      response.status(500).json({ message: "Lỗi hệ thống khi tải ảnh" });
    }
  }
);

router.get("/commentsOfUser/:userId", async (request, response) => {
  const userId = request.params.userId;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return response.status(400).json({ message: "ID người dùng không hợp lệ" });
  }

  try {
    const allPhotos = await Photo.find({});
    const userComments = [];

    allPhotos.forEach((photo) => {
      if (photo.comments && photo.comments.length > 0) {
        photo.comments.forEach((comment) => {
          if (comment.user_id && comment.user_id.toString() === userId) {
            userComments.push({
              photo_id: photo._id,
              photo_owner_id: photo.user_id,
              file_name: photo.file_name,
              comment_text: comment.comment,
              date_time: comment.date_time,
            });
          }
        });
      }
    });

    response.status(200).json(userComments);
  } catch (err) {
    console.error("Lỗi khi lấy lịch sử bình luận:", err);
    response.status(500).json({ message: "Lỗi hệ thống" });
  }
});

module.exports = router;
