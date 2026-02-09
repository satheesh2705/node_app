import { Router } from "express";
import { validationFilter } from "../middlewares/validation-filter.middleware.js";
import {
  createCategorySchema,
  organizationId,
  organizationSchema,
  paramShema,
  updateCategorySchema,
  updateOrganizationSchema,
} from "../validators/organization.validator.js";
import {
  activateOrganization,
  createCategory,
  createOrganization,
  deleteCategory,
  deleteOrganization,
  getAdminWorkspaceList,
  getOrganizationById,
  getTopCategory,
  updateCategory,
  updateOrganization,
} from "../services/organization.service.js";
import { uploadMiddleware } from "../common/media-handler.js";
import { passwordSchema } from "../validators/post.validator.js";
import { handleControllerError } from "../common/error-utils.js";
import { getBaseOrigin } from "../common/util.js";

const router = Router();

router.post(
  "/create",
  uploadMiddleware("iconUrl", { fileTypes: ["jpeg", "png", "svg"], maxSizeMB: 2 }),
  validationFilter(organizationSchema, "body"),
  async (req, res) => {
    try {
      const origin = await getBaseOrigin(req);
      const { adminEmail, adminName, ...orgInfo } = req.body;
      const response = await createOrganization(adminEmail, adminName, orgInfo, req.file, origin);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'create Organization', res);
    }
  }
);

router.post("/activate", validationFilter(passwordSchema, 'body'), async (req, res) => {
  try {
    const response =  await activateOrganization(req?.activationInfo, req.body);
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'activate Organization', res);
  }
});

router.get("/list", async (req, res) => {
  try {
    const response = await getAdminWorkspaceList({ ...req?.query });
    return res.status(response?.code || 200).json(response);
  } catch (error) {
    return handleControllerError(error, 'organization list', res);
  }
});

router.post(
  "/create-category",
  uploadMiddleware("iconUrl", { fileTypes: ["jpeg", "png", "svg", "JPEG", "PNG", "SVG" ], maxSizeMB: 2 }),
  validationFilter(createCategorySchema, "body"),
  async (req, res) => {
    try {
      const response =  await createCategory(req?.body, req?.file);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'create-category', res);
    }
  }
);

router.put(
  "/update-category",
  uploadMiddleware("iconUrl", { fileTypes: ["jpeg", "png", "svg", "JPEG", "PNG", "SVG" ], maxSizeMB: 2 }),
  validationFilter(updateCategorySchema, "body"),
  async (req, res) => {
    try {
      const response = await updateCategory(req?.body, req?.file);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'update-category', res);
    }
  }
);

router.get("/top-category", async (req, res) => {
  try {
    const response = await getTopCategory();
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'top-category', res);
  }
});

router.get(
  "/:id",
  validationFilter(organizationId, "params"),
  async (req, res) => {
    try {
      const response = await getOrganizationById(req.params);
      return res.status(response?.code || 200).json(response);
    } catch (error) {
      return handleControllerError(error, 'Get Organization By Id ', res);
    }
  }
);

router.put(
  "/update",
  uploadMiddleware("iconUrl", { fileTypes: ["jpeg", "png", "svg", "JPEG", "PNG", "SVG" ], maxSizeMB: 2 }),
  validationFilter(updateOrganizationSchema, "body"), 
  async (req, res) => {
    try {
      const iconFile = req?.file
      const response = await updateOrganization(iconFile, req?.body);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'update Organization', res);
    }
  }
);

router.delete("/category/:id", validationFilter(paramShema, 'param'), async (req, res) => {
  try {
    const response = await deleteCategory(req.params.id);
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'delete category', res);
  }
});

router.delete("/:id", validationFilter(paramShema, 'param'), async (req, res) => {
  try {
    const response = await deleteOrganization(req.params.id);
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'delete organization ', res);
  }
});

export default router;
