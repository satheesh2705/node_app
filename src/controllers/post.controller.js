import { Router } from "express";
import {
  addComment,
  createPost,
  deletePost,
  getAllPosts,
  getCategoryList,
  getInteractions,
  getPostById,
  getTrendingPosts,
  toggleLike,
} from "../services/post.service.js";
import { validationFilter } from "../middlewares/validation-filter.middleware.js";
import {
  createComment,
  createPostSchema,
  getAllPostsSchema,
  getCategoriesList,
  getInteractionInfo,
  getTrendingPostsSchema,
} from "../validators/post.validator.js";
import { uploadWithValidation } from "../middlewares/upload.middleware.js";
import { handleControllerError } from "../common/error-utils.js";

const router = Router();

router.post(
  "/create",
  uploadWithValidation, 
  validationFilter(createPostSchema, "body"),
  async (req, res) => {
    try {

      const response = await createPost(req?.user, req?.body, req?.files);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'create post', res);
    }
  }
);

router.get("/interactions", validationFilter(getInteractionInfo, 'query'), async (req, res) => {
  try {
    const response = await getInteractions(req?.user, req?.query);
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'interactions', res);
  }
});

router.delete("/:postId", async (req, res) => {
  try {
    const response = await deletePost(req?.user, req?.params?.postId);
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'delete post', res);
  }
});

router.post(
  "/list",
  validationFilter(getAllPostsSchema, "body"),
  async (req, res) => {
    try {
      const response = await getAllPosts(req?.user, req?.body);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'get all posts', res);
    }
  }
);

router.get("/like/:postId", async (req, res) => {
  try {
    const response = await toggleLike(req?.user, req?.params?.postId);
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'toggle like ', res);
  }
});

router.post(
  "/create-comment",
  validationFilter(createComment, "body"),
  async (req, res) => {
    try {
      const response = await addComment(req?.user, req?.body);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'create-comment', res);
    }
  }
);

router.get(
  "/category-list",
  validationFilter(getCategoriesList, "query"),
  async (req, res) => {
    try {
      const response = await getCategoryList(req?.query, req?.user);
      return res.status(response?.code).json(response);
    } catch (error) {
      return handleControllerError(error, 'category-list', res);
    }
  }
);

router.get("/trending", validationFilter(getTrendingPostsSchema, 'query'), async (req, res) => {
  try {
    const response = await getTrendingPosts(req?.user, req?.query);
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'get trending', res);
  }
});


router.get("/:postId", async (req, res) => {
  try {
    const response = await getPostById(req?.user, req?.params?.postId);
    return res.status(response?.code).json(response);
  } catch (error) {
    return handleControllerError(error, 'get post', res);
  }
});



export default router;
