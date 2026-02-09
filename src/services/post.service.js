import { CONSTANT_MESSAGE } from "../common/constants.js";
import { handleSuccess } from "../common/util.js";
import { StatusCodes as HttpStatus } from "http-status-codes";
import Post from "../models/post.model.js";
import Organization from "../models/organization.model.js";
import { HttpError } from "../common/response-handler.js";
import { col, fn, literal, Op } from "sequelize";
import PostLike from "../models/post-like.model.js";
import User from "../models/user.model.js";
import PostComment from "../models/post-comment.model.js";
import Category from "../models/category.model.js";
import { handleFileUploads } from "../common/media-handler.js";
import PostMedia from "../models/post-media.model.js";
import sequelize from "../config/database.js";
import { handleServiceError, handleTransactionError } from "../common/error-utils.js";

export const createPost = async (userInfo, postInfo, files) => {

  const transaction = await sequelize.transaction();

  try {

    const { userId, organizationId } = userInfo;
    const content = postInfo?.content ?? null;
    const categoryId = postInfo?.categoryId ?? null;


    const allFiles = [
      ...(files?.imageFile || []),
      ...(files?.videoFile || []),
      ...(files?.audioFile || []),
    ];

    if (!allFiles?.length && !content) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.PROVIDE_VALID_CONTENTS_FOR_POST,
        HttpStatus.BAD_REQUEST
      );
    }

    const org = await Organization.findOne({
      where: { organizationId, status: 1 },
      transaction,
    });

    if (!org) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_ACTIVE,
        HttpStatus.BAD_REQUEST
      );
    }

    let mediaUrls = [];
    if (allFiles?.length) {
      mediaUrls = await handleFileUploads(allFiles, organizationId);
      if(!mediaUrls.length){
        throw new HttpError(CONSTANT_MESSAGE.MESSAGE.FILE_UPLOAD_FAILED, HttpStatus.BAD_REQUEST)
      }
    }



    const categoryExists = await Category.findOne({
      where: { categoryId, status: 1 },
      transaction,
    });
    if (!categoryExists) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.CATEGORY_NOT_FOUND,
        HttpStatus.BAD_REQUEST
      );
    }

    const newPost = await Post.create(
      {
        userId,
        organizationId,
        categoryId,
        content: content ?? "",
      },
      { transaction }
    );

    const mediaRows = mediaUrls?.map((item) => ({
      postId: newPost.postId,
      organizationId,
      mediaUrl: item?.media_url,
      mediaType: item?.media_type,
    }));

    if(mediaRows.length) {
      await PostMedia.bulkCreate(mediaRows, { transaction });
    }

    await transaction.commit();

    let { userId: _userId, ...newPostInfo } = newPost.toJSON();

    return handleSuccess(
      { ...newPostInfo, PostMedia:mediaUrls },
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_CREATED,
      HttpStatus.CREATED
    );
  } catch (error) {
    await handleTransactionError(transaction, error, "createPost");
  }
};

export const getPostById = async (userInfo, postId) => {
  try {
    const { userId, organizationId, isActive } = userInfo;

    if (!isActive) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_ACTIVE_OR_NOT_FOUND,
        HttpStatus.BAD_REQUEST
      );
    }

    const post = await Post.findOne({
      where: { postId, organizationId },
      attributes: {
        exclude: ["userId", "categoryId"],
        include: [
          [fn("COUNT", fn("DISTINCT", col("PostLikes.like_id"))), "likeCount"],
          [
            fn(
              "COUNT",
              literal(`DISTINCT CASE WHEN "PostComments"."reply_comment_id" IS NULL THEN "PostComments"."comment_id" END`)
            ),
            "commentCount"
          ],
          [col("Category.category_name"), "category_name"],
          [
            literal(`
              CASE
                WHEN COUNT(DISTINCT CASE WHEN "PostLikes"."user_id" = '${userId}' THEN "PostLikes"."like_id" END) > 0
                THEN true
                ELSE false
              END
            `),
            "isLiked",
          ],
        ],
      },
      include: [
        { model: PostLike, attributes: [] },
        { model: PostComment, attributes: [] },
        { model: User, attributes: ["name", "email", "profileUrl"] },
        { model: Category, attributes: [] },
        { model: PostMedia, attributes: ["mediaUrl", "mediaType"], separate: true,},
      ],
      group: ["Post.post_id", "Post.organization_id", "User.user_id", "Category.category_id"],
    });


    if (!post) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_FOUND,
        HttpStatus.NOT_FOUND
      );
    }

    let postInfo = {};
    if (post && post.dataValues) {
      const { userId: _userId, ...rest } = post.dataValues;
      postInfo = rest;
    }

    return handleSuccess(
      postInfo,
      CONSTANT_MESSAGE.MESSAGE.SUCCESS,
      HttpStatus.OK
    );
  } catch (error) {
    handleServiceError(error, 'getPostById');
  }
};

export const deletePost = async (userInfo, postId) => {
  try {
    const { organizationId, isActive } = userInfo;

    if (!isActive) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_ACTIVE_OR_NOT_FOUND,
        HttpStatus.BAD_REQUEST
      );
    }

    const post = await Post.findOne({
      where: { postId, organizationId },
    });

    if (!post) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_FOUND,
        HttpStatus.NOT_FOUND
      );
    }
    await post.destroy();

    return handleSuccess(
      null,
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_DELETED,
      HttpStatus.OK
    );
  } catch (error) {
    handleServiceError(error, 'deletePost');
  }
};

export const getAllPosts = async (userInfo, query) => {
  try {
    const { userId, organizationId, roleId } = userInfo;
    const {
      page = 1,
      limit = 10,
      search,
      startDate,
      endDate,
      byUserId,
      latest = false,
      isTrending = false,
      categoryId,
      status,
      sortBy = "createdAt",
      sortOrder = "DESC",
    } = query;

    const org = await Organization.findOne({
      where: { organizationId, status: 1 },
    });

    if (!org) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.NOT_ACTIVE,
        HttpStatus.BAD_REQUEST
      );
    }

    const offset = (page - 1) * limit;
    const filters = { organizationId };

    // Filter by categoryId
    if (categoryId) {
      filters.categoryId = categoryId;
    }

    if (byUserId) {
      filters.userId = userId;
    }

    if (search) {
      filters.content = { [Op.iLike]: `%${search}%` };
    }

    if (startDate && endDate) {
      filters.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)],
      };
    } else if (startDate) {
      filters.createdAt = { [Op.gte]: new Date(startDate) };
    } else if (endDate) {
      filters.createdAt = { [Op.lte]: new Date(endDate) };
    }

    // Determine order
    let order = [[sortBy, sortOrder]];
    if (latest) {
      order = [["createdAt", "DESC"]];
    }

    // Build query options
    let queryOptions = {
      where: filters,
      order,
      limit,
      offset,
      attributes: {
        exclude: ["userId", "categoryId"],
        include: [
          [fn("COUNT", fn("DISTINCT", col("PostLikes.like_id"))), "likeCount"],
          [
            fn(
              "COUNT",
              literal(`DISTINCT CASE WHEN "PostComments"."reply_comment_id" IS NULL THEN "PostComments"."comment_id" END`)
            ),
            "commentCount"
          ],
          [col("Category.category_name"), "category_name"],
          [
            literal(`
              CASE
                WHEN COUNT(DISTINCT CASE WHEN "PostLikes"."user_id" = '${userId}' THEN "PostLikes"."like_id" END) > 0
                THEN true
                ELSE false
              END
            `),
            "isLiked",
          ],
        ],
      },
      include: [
        { model: PostLike, attributes: [] },
        { model: PostComment, attributes: [] },
        { model: User, attributes: ["userId", "name", "email", "profileUrl"] },
        { model: Category, attributes: [] },
        { model: PostMedia, attributes: ["mediaUrl", "mediaType"], separate: true, },
      ],
      group: [
        "Post.post_id",
        "Post.organization_id",
        "Category.category_name",
        "User.user_id",
        "User.name",
        "User.email",
        "User.profile_url",
      ],
      subQuery: false,
    };

    // If isTrending is true, add trending score and sort by it
    // Fetches trending posts based on engagement or views.
    // averageScore =  (Likes + Top-level comments) ÷ (Post age in hours + 1)
    if (isTrending) {
      queryOptions.attributes.include.push([
        literal(`
    COALESCE(
      ROUND(
        (
          COUNT(DISTINCT "PostLikes"."like_id") +
          COUNT(DISTINCT CASE
            WHEN "PostComments"."reply_comment_id" IS NULL
            THEN "PostComments"."comment_id"
          END)
        )
        /
        GREATEST(
          EXTRACT(EPOCH FROM (NOW() - "Post"."created_at")) / 86400,
          1
        )::numeric,
        3
      ),
      0
    )
  `),
        "trendingScore",
      ]);

      queryOptions.order = [[literal('"trendingScore"'), "DESC"], ["createdAt", "DESC"]];
    }

    const { count, rows } = await Post.findAndCountAll(queryOptions);

    return handleSuccess(
      {
        total: count.length ? count.length : count,
        page,
        limit,
        totalPage: Math.ceil(count.length / limit),
        posts: rows,
      },
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
    );
  } catch (error) {
    handleServiceError(error, 'getAllPosts');
  }
};

export const toggleLike = async (userInfo, postId) => {
  try {
    const { userId, organizationId } = userInfo;

    const org = await Organization.findOne({
      where: { organizationId, status: 1 },
    });
    if (!org)
      throw new HttpError("Organization not active", HttpStatus.BAD_REQUEST);

    const post = await Post.findOne({
      where: { postId, organizationId },
    });

    if (!post) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.POST_NOT_FOUND_OR_NOT_IN_ORG
      );
    }

    const existingLike = await PostLike.findOne({ where: { userId, postId } });

    if (existingLike) {
      await existingLike.destroy();
      return handleSuccess({}, CONSTANT_MESSAGE.MESSAGE.UNLIKE_SUCCESSFULLY);
    } else {
      const newLike = await PostLike.create({ userId, postId, organizationId });
      const { userId: _userId, ...likeInfo } = newLike?.dataValues || {};
      return handleSuccess(
        likeInfo,
        CONSTANT_MESSAGE.MESSAGE.LIKED_SUCCESSFULLY,
        HttpStatus.CREATED
      );
    }
  } catch (error) {
    handleServiceError(error, 'toggleLike');
  }
};

export const addComment = async (userInfo, { postId, comment, replyCommentId }) => {
  try {
    const { userId, organizationId } = userInfo;

    // Check if user is active
    const user = await User.findOne({
      where: { userId, organizationId, is_active: 1 },
    });
    if (!user){
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.NOT_ACTIVE_OR_NOT_FOUND);
    }
    // Check if post exists
    const post =  await Post.findOne({
      where: { postId, organizationId },
    });
    if (!post) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.POST_NOT_FOUND_OR_NOT_IN_ORG
      );
    }

    if (replyCommentId) {
      const parentComment = await PostComment.findOne({
        where: { commentId: replyCommentId, postId },
      });
      if (!parentComment) {
        throw new HttpError("Parent comment not found for this post", HttpStatus.BAD_REQUEST);
      }
    }

    const newComment = await PostComment.create({
      userId,
      postId,
      comment,
      replyCommentId: replyCommentId || null,
      organizationId,
    });

    const { userId: _userId, ...commentInfo } = newComment.dataValues;

    return handleSuccess(
      {
        commentInfo, 
        email:user?.email, 
        name:user?.name, 
        profileUrl:user?.profileUrl
      },
      replyCommentId ? "Reply added successfully" : "Comment added successfully",
      HttpStatus.CREATED
    );
  } catch (error) {
    handleServiceError(error, 'addComment');
  }
};


export const getInteractions = async (userInfo, { postId, page = 1, limit = 10 }) => {
  try {
    const { organizationId } = userInfo;

    page = Number(page) || 1;
    limit = Number(limit) || 10;
    const offset = (page - 1) * limit;

    const post = await Post.findOne({ where: { postId, organizationId } });
    if (!post) {
      throw new HttpError(
        CONSTANT_MESSAGE.MESSAGE.POST_NOT_FOUND_OR_NOT_IN_ORG,
        HttpStatus.BAD_REQUEST
      );
    }

    const { rows: parentComments, count: commentsTotal } = await PostComment.findAndCountAll({
      where: { postId, replyCommentId: null },
      attributes: { exclude: ["userId", "organizationId"] },
      include: [
        {
          model: User, 
          attributes: ["name", "email", "profileUrl"],
        },
        {
          model: PostComment, 
          as:'replies',
          attributes: { exclude: ["userId", "organizationId"] },
          include: [
            {
              model: User,
              attributes: ["name", "email", "profileUrl"],
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit,
      offset,
    });

    const response = {
      postId,
      comments: parentComments,
      pagination: {
        page,
        limit,
        totalComments: commentsTotal,
        commentsPageCount: Math.ceil(commentsTotal / limit),
      },
    };

    return handleSuccess(response, CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED);
  } catch (error) {
    handleServiceError(error, 'getInteractions');
  }
};


export const getCategoryList = async ({ search, isTrending = false }, userInfo) => {
  try {
      const { roleId, organizationId } = userInfo;

      const where = {};
      if (roleId !== 500) {
        where.status = 1;
      }
      if (search) {
        where.categoryName = { [Op.iLike]: `%${search}%` };
      }
      
      let queryOptions = {
        where,
        order: [["createdAt", "DESC"]],
      };

      if (isTrending) {
        queryOptions = {
          ...queryOptions,
          attributes: {
            include: [[fn("COUNT", col("Posts.post_id")), "postCount"]],
          },
          include: [
            {
              model: Post,
              attributes: [],
              required: false,
              where: { organizationId },
            },
          ],
          group: ["Category.category_id"],
          order: [[literal('"postCount"'), "DESC"]], 
        };
      }

      const rows = await Category.findAll(queryOptions);

      return handleSuccess(
        rows,
        CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
      );
    } catch (error) {
      handleServiceError(error, 'getCategoryList');
    }
  };


export const getTrendingPosts = async (userInfo, query) => {
  try {
    const { userId, organizationId } = userInfo;
    const { page = 1, limit = 10, categoryId, search } = query;

    const org = await Organization.findOne({
      where: { organizationId, status: 1 },
    });
    if (!org) throw new HttpError(CONSTANT_MESSAGE.MESSAGE.NOT_ACTIVE, HttpStatus.BAD_REQUEST);

    const offset = (page - 1) * limit;

    const filters = { organizationId };
    if (categoryId) filters.categoryId = categoryId;
    if (search) filters.content = { [Op.iLike]: `%${search}%` };

   const { count, rows } = await Post.findAndCountAll({
      where: filters,
      attributes: {
        include: [
          [fn("COUNT", fn("DISTINCT", col("PostLikes.like_id"))), "likeCount"],
          [
            fn(
              "COUNT",
              literal(`DISTINCT CASE WHEN "PostComments"."reply_comment_id" IS NULL THEN "PostComments"."comment_id" END`)
            ),
            "commentCount",
          ],
          [
            literal(`
              COALESCE(
                ROUND(
                  (
                    (COUNT(DISTINCT "PostLikes"."like_id") + 
                    COUNT(DISTINCT CASE WHEN "PostComments"."reply_comment_id" IS NULL 
                                        THEN "PostComments"."comment_id" END)) 
                    / (EXTRACT(EPOCH FROM (NOW() - "Post"."created_at"))/3600 + 1)
                  )::numeric, 3
                ), 0
              )
            `),
            "averageScore",
          ],
          [col("Category.category_name"), "category_name"],
          [
            literal(`CASE WHEN COUNT(DISTINCT CASE WHEN "PostLikes"."user_id" = '${userId}' THEN "PostLikes"."like_id" END) > 0 THEN true ELSE false END`),
            "isLiked",
          ],
        ],
      },
      include: [
        { model: PostLike, attributes: [] },
        { model: PostComment, attributes: [] },
        { model: User, attributes: ["userId", "name", "email", "profileUrl"] },
        { model: Category, attributes: [] },
        { model: PostMedia, attributes: ["mediaUrl", "mediaType"], separate: true },
      ],
      group: [
        "Post.post_id",
        "Post.organization_id",
        "Category.category_name",
        "User.user_id",
        "User.name",
        "User.email",
        "User.profile_url",
      ],
      having: literal(`
        (COUNT(DISTINCT "PostLikes"."like_id") + 
        COUNT(DISTINCT CASE WHEN "PostComments"."reply_comment_id" IS NULL 
                            THEN "PostComments"."comment_id" END)) > 0
      `),
      order: [[literal(`"averageScore"`), "DESC"], ["createdAt", "DESC"]],
      limit,
      offset,
      subQuery: false,
    });


    const totalPosts = Array.isArray(count) ? count.length : count;

    return handleSuccess(
      {
        
        posts: rows,
        pagination:{
          total: totalPosts,
          page,
          limit,
          totalPage: Math.ceil(totalPosts / limit),
        }
      },
      CONSTANT_MESSAGE.MESSAGE.SUCCESSFULLY_FETCHED
    );
  } catch (error) {
    handleServiceError(error, 'getTrendingPosts')
  }
};
