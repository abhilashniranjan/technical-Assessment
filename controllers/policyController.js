const Models = require("../models");

// Search by username
exports.searchPolicy = async (req, res) => {
  try {
    const { username } = req.query;
    if (!username) return res.status(400).json({ error: "username required" });

    const users = await Models.User.find({
      $or: [
        { firstName: new RegExp(username, "i") },
        { email: new RegExp(username, "i") },
      ],
    });

    if (!users.length) return res.json({ policies: [] });

    const userIds = users.map((u) => u._id);

    const policies = await Models.Policy.aggregate([
      { $match: { user: { $in: userIds } } },
      {
        $lookup: {
          from: "users",
          localField: "user",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $lookup: {
          from: "carriers",
          localField: "carrier",
          foreignField: "_id",
          as: "carrier",
        },
      },
      { $unwind: { path: "$carrier", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "lobs",
          localField: "category",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "agents",
          localField: "agent",
          foreignField: "_id",
          as: "agent",
        },
      },
      { $unwind: { path: "$agent", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          policy_number: 1,
          policy_start_date: 1,
          policy_end_date: 1,
          "user.firstName": 1,
          "user.email": 1,
          "carrier.company_name": 1,
          "category.category_name": 1,
          "agent.name": 1,
        },
      },
    ]);

    res.json({ policies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Aggregate policies by user
exports.aggregateByUser = async (req, res) => {
  try {
    const agg = await Models.Policy.aggregate([
      {
        $group: {
          _id: "$user",
          count: { $sum: 1 },
          policies: {
            $push: {
              policy_number: "$policy_number",
              start: "$policy_start_date",
              end: "$policy_end_date",
            },
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          _id: 0,
          userId: "$user._id",
          firstName: "$user.firstName",
          email: "$user.email",
          policyCount: "$count",
          policies: 1,
        },
      },
    ]);

    res.json({ aggregated: agg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
