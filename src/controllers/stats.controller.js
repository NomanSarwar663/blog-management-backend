const Post = require("../models/Post");

const getPostStats = async (req, res) => {
  const [summary, topAuthors] = await Promise.all([
    Post.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),
    Post.aggregate([
      {
        $group: {
          _id: "$author",
          postCount: { $sum: 1 },
        },
      },
      {
        $sort: {
          postCount: -1,
        },
      },
      {
        $limit: 5,
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "author",
        },
      },
      {
        $unwind: "$author",
      },
      {
        $project: {
          _id: 0,
          authorId: "$author._id",
          name: "$author.name",
          email: "$author.email",
          role: "$author.role",
          postCount: 1,
        },
      },
    ]),
  ]);

  const totalPosts = summary.reduce((sum, item) => sum + item.count, 0);
  const publishedPosts = summary.find((item) => item._id === "published")?.count || 0;
  const draftPosts = summary.find((item) => item._id === "draft")?.count || 0;

  return res.json({
    totalPosts,
    publishedPosts,
    draftPosts,
    topAuthors,
  });
};

module.exports = {
  getPostStats,
};
