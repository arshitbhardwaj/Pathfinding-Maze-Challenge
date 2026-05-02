exports.profile = async (req, res) => {
  res.json({ user: { id: req.user.id, email: req.user.email, role: req.user.role } });
};

