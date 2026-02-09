import sequelize from "../config/database.js";
import AssignedQuestion from "./assigned-questions.model.js";
import Category from "./category.model.js";
import QuestionOption from "./options.model.js";
import OrganizationDomain from "./organization-domain.model.js";
import Organization from "./organization.model.js";
import PostComment from "./post-comment.model.js";
import PostLike from "./post-like.model.js";
import PostMedia from "./post-media.model.js";
import Post from "./post.model.js";
import Question from "./question.model.js";
import Role from "./role.model.js";
import UserAnswer from "./user-answer.model.js";
import User from "./user.model.js";

Organization.hasMany(User, { foreignKey: "organizationId" });
User.belongsTo(Organization, { foreignKey: "organizationId" });

Role.hasMany(User, { foreignKey: "roleId" });
User.belongsTo(Role, { foreignKey: "roleId" });

Post.hasMany(PostLike, { foreignKey: "postId" });
PostLike.belongsTo(Post, { foreignKey: "postId" });

Post.hasMany(PostComment, { foreignKey: "postId" });
PostComment.belongsTo(Post, { foreignKey: "postId" });


PostComment.hasMany(PostComment, { foreignKey: "replyCommentId", as: "replies" });
PostComment.belongsTo(PostComment, { foreignKey: "replyCommentId"});


Post.belongsTo(Category, { foreignKey: "categoryId" });
Category.hasMany(Post, { foreignKey: "categoryId" });

User.hasMany(PostLike, { foreignKey: "userId", as: "userLikes" });
PostLike.belongsTo(User, { foreignKey: "userId" });

// User → Comments
User.hasMany(PostComment, { foreignKey: "userId", as: "userComments" });
PostComment.belongsTo(User, { foreignKey: "userId" });

User.hasMany(Post, { foreignKey: "userId" });
Post.belongsTo(User, { foreignKey: "userId" });

Organization.hasMany(Post, { foreignKey: "organizationId" });
Post.belongsTo(Organization, { foreignKey: "organizationId" });

Category.hasMany(Post, { foreignKey: "categoryId" });
Post.belongsTo(Category, { foreignKey: "categoryId" });

Question.belongsTo(Category, { foreignKey: "categoryId" });
Category.hasMany(Question, { foreignKey: "categoryId" });

Question.hasMany(QuestionOption, { foreignKey: "questionId" });
QuestionOption.belongsTo(Question, { foreignKey: "questionId" });

AssignedQuestion.belongsTo(Question, { foreignKey: "questionId" });
Question.hasMany(AssignedQuestion, { foreignKey: "questionId" });

Question.hasMany(UserAnswer, { foreignKey: "questionId" });
UserAnswer.belongsTo(Question, { foreignKey: "questionId" });

UserAnswer.belongsTo(QuestionOption, { foreignKey: "optionId" });
QuestionOption.hasMany(UserAnswer, { foreignKey: "optionId" });

AssignedQuestion.belongsTo(Category, {foreignKey: "categoryId",});
Category.hasMany(AssignedQuestion, { foreignKey: "categoryId",});

Organization.hasMany(OrganizationDomain, {foreignKey: "organizationId"});
OrganizationDomain.belongsTo(Organization, { foreignKey: "organizationId" });

User.hasMany(UserAnswer, { foreignKey: "userId" });
UserAnswer.belongsTo(User, { foreignKey: "userId" });

Category.hasMany(UserAnswer, { foreignKey: "userId" });
UserAnswer.belongsTo(Category, { foreignKey: "userId" });

Post.hasMany(PostMedia, {foreignKey: "postId" });
PostMedia.belongsTo(Post, {foreignKey: "postId"});


const db = {
  sequelize,
  Organization,
  Role,
  User,
  Post,
  PostLike,
  PostComment,
  Category,
  Question,
  QuestionOption,
  AssignedQuestion,
  UserAnswer,
  OrganizationDomain,
  PostMedia
  
};

export default db;
