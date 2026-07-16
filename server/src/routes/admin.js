import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import requireAdmin from "../middleware/roleMiddleware.js";
import {
  addUserToGroup,
  createGroup,
  createUser,
  getAllGroup,
  getGroup,
  getUser,
  getUsers,
  getgroupMember
} from "../controllers/adminController.js";

const router = express.Router();

router.use(authMiddleware);
router.use(requireAdmin);

router.post("/create-user", createUser);
router.get("/users", getUsers);
router.get("/users/:id", getUser);

router.post("/create-group", createGroup);
router.post("/:id/add-users", addUserToGroup);
router.get("/group/:id", getGroup);
router.get("/group/getgroupMember/:id", getgroupMember);

// super admin
router.get("/groups", getAllGroup);
export default router;
