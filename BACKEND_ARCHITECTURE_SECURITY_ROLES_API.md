# LFB Backend Application Documentation

## 1. Architecture Overview

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                            CLIENT REQUESTS                         │
│                    (Frontend Web Application)                      │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          │ HTTPS + Bearer Token
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         LOAD BALANCER                              │
│                      (Production Setup)                            │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       EXPRESS.JS SERVER                            │
│                        (Node.js Runtime)                           │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │                    MIDDLEWARE LAYER                         │  │
│  │                                                             │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────┐│  │
│  │  │    CORS     │ │   LOGGER    │ │    VALIDATION FILTER    ││  │
│  │  │             │ │             │ │                         ││  │
│  │  │ • Origin    │ │ • Request   │ │ • Joi Schema            ││  │
│  │  │   Check     │ │   Tracking  │ │ • Body Validation       ││  │
│  │  │ • Headers   │ │ • Error     │ │ • Header Validation     ││  │
│  │  │ • Methods   │ │   Logging   │ │ • Parameter Validation  ││  │
│  │  └─────────────┘ └─────────────┘ └─────────────────────────┘│  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │                 AUTHENTICATION LAYER                        │  │
│  │                                                             │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────┐│  │
│  │  │    AUTH     │ │    ROLE     │ │    ORGANIZATION         ││  │
│  │  │ MIDDLEWARE  │ │   GUARD     │ │    ACTIVATION           ││  │
│  │  │             │ │             │ │                         ││  │
│  │  │ • JWT       │ │ • Super     │ │ • Workspace             ││  │
│  │  │   Verify    │ │   Admin     │ │   Validation            ││  │
│  │  │ • Token     │ │   Check     │ │ • Context Setting       ││  │
│  │  │   Decrypt   │ │ • Role      │ │ • Access Control        ││  │
│  │  │ • User      │ │   Validate  │ │                         ││  │
│  │  │   Context   │ │             │ │                         ││  │
│  │  └─────────────┘ └─────────────┘ └─────────────────────────┘│  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │                   CONTROLLER LAYER                          │  │
│  │                                                             │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────┐│  │
│  │  │    AUTH     │ │    ORG      │ │        POST             ││  │
│  │  │ CONTROLLER  │ │ CONTROLLER  │ │     CONTROLLER          ││  │
│  │  │             │ │             │ │                         ││  │
│  │  │ • Login     │ │ • Create    │ │ • Create Post           ││  │
│  │  │ • Register  │ │ • Update    │ │ • Delete Post           ││  │
│  │  │ • Activate  │ │ • List      │ │ • Like/Unlike           ││  │
│  │  │ • OTP       │ │ • Category  │ │ • Comments              ││  │
│  │  │ • Token     │ │   CRUD      │ │ • Interactions          ││  │
│  │  │   Refresh   │ │ • Delete    │ │ • Category List         ││  │
│  │  └─────────────┘ └─────────────┘ └─────────────────────────┘│  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │                     SERVICE LAYER                           │  │
│  │                                                             │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────┐│  │
│  │  │    AUTH     │ │    ORG      │ │        POST             ││  │
│  │  │  SERVICE    │ │  SERVICE    │ │      SERVICE            ││  │
│  │  │             │ │             │ │                         ││  │
│  │  │ • JWT       │ │ • Business  │ │ • Business Logic        ││  │
│  │  │   Logic     │ │   Logic     │ │ • Data Processing       ││  │
│  │  │ • OTP       │ │ • Data      │ │ • File Handling         ││  │
│  │  │   Generate  │ │   Transform │ │ • Interactions          ││  │
│  │  │ • Email     │ │ • Filtering │ │                         ││  │
│  │  │   Send      │ │ • Relations │ │                         ││  │
│  │  └─────────────┘ └─────────────┘ └─────────────────────────┘│  │
│  │                                                             │  │
│  │  ┌─────────────┐ ┌─────────────────────────────────────────┐│  │
│  │  │     OTP     │ │            PUBLIC SERVICE               ││  │
│  │  │   SERVICE   │ │                                         ││  │
│  │  │             │ │ • Email Service (SendGrid)              ││  │
│  │  │ • Generate  │ │ • SMS Service (Twilio)                  ││  │
│  │  │ • Validate  │ │ • File Upload (AWS S3)                  ││  │
│  │  │ • Store     │ │ • Media Processing                      ││  │
│  │  │ • Expire    │ │                                         ││  │
│  │  └─────────────┘ └─────────────────────────────────────────┘│  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │                      DATA LAYER                             │  │
│  │                                                             │  │
│  │  ┌─────────────────────────────────────────────────────────┐│  │
│  │  │                 SEQUELIZE ORM                           ││  │
│  │  │                                                         ││  │
│  │  │ ┌─────────────┐ ┌─────────────┐ ┌─────────────────────┐││  │
│  │  │ │    USER     │ │    ORG      │ │        POST         │││  │
│  │  │ │   MODEL     │ │   MODEL     │ │       MODEL         │││  │
│  │  │ │             │ │             │ │                     │││  │
│  │  │ │ • Users     │ │ • Orgs      │ │ • Posts             │││  │
│  │  │ │ • Roles     │ │ • Category  │ │ • Post Comments     │││  │
│  │  │ │ • Relations │ │ • Relations │ │ • Post Likes        │││  │
│  │  │ │ • Auth      │ │ • Hierarchy │ │ • Relations         │││  │
│  │  │ └─────────────┘ └─────────────┘ └─────────────────────┘││  │
│  │  └─────────────────────────────────────────────────────────┘│  │
│  └─────────────────────────────────────────────────────────────┘  │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          │ TCP Connection Pool
                          ▼
┌───────────────────────────────────────────────────────────────────┐
│                         MYSQL DATABASE                            │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │                        TABLES                               │  │
│  │                                                             │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────┐│  │
│  │  │    users    │ │     orgs    │ │        posts            ││  │
│  │  │             │ │             │ │                         ││  │
│  │  │ • user_id   │ │ • org_id    │ │ • post_id               ││  │
│  │  │ • email     │ │ • name      │ │ • content               ││  │
│  │  │ • role_id   │ │ • is_active │ │ • category_id           ││  │
│  │  │ • org_id    │ │ • created   │ │ • created_by            ││  │
│  │  │ • is_active │ │             │ │                         ││  │
│  │  └─────────────┘ └─────────────┘ └─────────────────────────┘│  │
│  │                                                             │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────┐│  │
│  │  │    roles    │ │ categories  │ │     post_comments       ││  │
│  │  │             │ │             │ │                         ││  │
│  │  │ • role_id   │ │ • cat_id    │ │ • comment_id            ││  │
│  │  │ • name      │ │ • name      │ │ • post_id               ││  │
│  │  │ • enum      │ │ • org_id    │ │ • user_id               ││  │
│  │  │ • super_    │ │ • is_active │ │ • content               ││  │
│  │  │   admin     │ │             │ │                         ││  │
│  │  │ • org_admin │ │             │ │                         ││  │
│  │  │ • org_user  │ │             │ │                         ││  │
│  │  └─────────────┘ └─────────────┘ └─────────────────────────┘│  │
│  └─────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    EXTERNAL SERVICES                                │
│                                                                     │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────────────┐│
│  │   SendGrid  │ │   Twilio    │ │            AWS S3               ││
│  │             │ │             │ │                                 ││
│  │ • Email     │ │ • SMS       │ │ • File Storage                  ││
│  │   Service   │ │   Service   │ │ • Media Upload                  ││
│  │ • OTP       │ │ • OTP       │ │ • CDN Distribution              ││
│  │   Delivery  │ │   Delivery  │ │ • Backup Storage                ││
│  └─────────────┘ └─────────────┘ └─────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
```

### Technology Stack

| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| **Runtime** | Node.js | Latest | JavaScript runtime environment |
| **Framework** | Express.js | 5.1.0 | Web application framework |
| **Database ORM** | Sequelize | 6.37.7 | Object-relational mapping |
| **Database** | MySQL | 2 (mysql2:3.14.3) | Relational database |
| **Authentication** | JWT | 9.0.2 | Token-based authentication |
| **Validation** | Joi | 18.0.0 | Schema validation |
| **Password** | Bcrypt | 6.0.0 | Password hashing |
| **Logging** | Pino | 9.9.0 | Structured logging |
| **File Upload** | Multer | 2.0.2 | Multipart form handling |
| **AWS Integration** | AWS SDK S3 | 3.864.0 | Cloud file storage |
| **Email Service** | SendGrid | 8.1.5 | Email delivery |
| **SMS Service** | Twilio | 5.8.0 | SMS delivery |
| **Security** | CORS | 2.8.5 | Cross-origin resource sharing |

### Directory Structure

backend/
├── src/
│   ├── common/                    
│   │   ├── constants.js           # Application constants
│   │   ├── logger.js              # Logging configuration
│   │   ├── media-handler.js       # File handling utilities
│   │   ├── response-handler.js    # HTTP response utilities
│   │   └── util.js                # Common utilities & JWT
│   ├── config/                    
│   │   └── database.js            # Sequelize database config
│   ├── controllers/               
│   │   ├── auth.controller.js             # Authentication routes
│   │   ├── organization.controller.js     # Organization routes
│   │   ├── post.controller.js             # Post management routes
│   │   ├── user-questionnaire.controller.js   # User questionnaire routes
│   │   └── admin-questionnaire.controller.js  # Admin questionnaire routes
│   ├── middlewares/               
│   │   ├── auth.middleware.js              # JWT authentication
│   │   ├── logger.middleware.js            # Request logging
│   │   ├── org-activate.middleware.js      # Workspace activation
│   │   ├── super-admin-guard.middleware.js # Role protection
│   │   └── validation-filter.middleware.js # Request validation
│   ├── models/                    
│   │   ├── category.model.js              # Category schema
│   │   ├── organization.model.js          # Organization schema
│   │   ├── post.model.js                  # Post schema
│   │   ├── post-comment.model.js          # Comment schema
│   │   ├── post-like.model.js             # Like schema
│   │   ├── role.model.js                  # Role schema
│   │   ├── user.model.js                  # User schema
│   │   ├── question.model.js              # Question schema
│   │   ├── user-answer.model.js           # User answer schema
│   │   ├── post-media.model.js            # Post media schema
│   │   ├── assigned-questions.model.js    # Assigned questions schema
│   │   ├── options.model.js               # Options schema
│   │   └── index.js                       # Model associations
│   ├── routes/                    
│   │   └── router.js                      # Main router setup
│   ├── services/                  
│   │   ├── auth.service.js                 # Authentication logic
│   │   ├── organization.service.js         # Organization logic
│   │   ├── otp.service.js                  # OTP generation/validation
│   │   ├── post.service.js                 # Post management logic
│   │   ├── public.service.js               # External service integration
│   │   ├── admin-questionnaire.service.js  # Admin questionnaire business logic
│   │   └── user-questionnaire.service.js   # User questionnaire business logic
│   └── validators/                
│       ├── auth.validator.js                # Auth validation rules
│       ├── organization.validator.js        # Organization validation rules
│       ├── post.validator.js                # Post validation rules
│       ├── admin-questionnaire.validator.js # Admin questionnaire validation rules
│       └── user-questionnaire.validator.js  # User questionnaire validation rules
├── index.js                                 # Application entry point
├── package.json                             # Dependencies and scripts
├── eslint.config.js                         # Code linting rules
└── .env                                     # Environment variables


# Partition Creation for Multi-Organization Tables

## Why this is needed
In a multi-organization system, tables such as `posts`, `post_likes`, `post_comments`, `questions`, `question_options`, `assigned_questions`, `user_answers`, `post_media`, and others can grow very large. Storing all organizations’ data in the same table can lead to slow queries and maintenance challenges.  

To solve this, we create **separate partitions for each organization**. This approach improves query performance, simplifies data management, and allows for easier scaling as more organizations are added.

## How it works
For every new organization, a partition is created for each table that requires it. Indexes are also created on these partitions to ensure efficient queries. This process ensures that each organization’s data is **isolated in its own partition**, making the system more performant and maintainable.

## When it runs
The partition creation script is executed **whenever a new organization is added** to the system. This ensures that all required tables have their corresponding partitions ready before any data is inserted.

## Benefits
- Faster queries for organization-specific data.  
- Easier backup, restore, and data deletion per organization.  
- Scalable structure for adding new organizations without affecting existing data.


## 2. Security Implementation

### Authentication & Authorization Flow

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│  Client  │────▶│  Auth    │────▶│   JWT    │────▶│ Database │
│ Request  │     │Middleware│     │ Verify   │     │  Query   │
└──────────┘     └──────────┘     └──────────┘     └──────────┘
                        │                │
                        ▼                ▼
                 ┌─────────────┐  ┌─────────────┐
                 │   Bearer    │  │   Decrypt   │
                 │   Token     │  │    Token    │
                 │ Extraction  │  │   Payload   │
                 └─────────────┘  └─────────────┘
                        │                │
                        ▼                ▼
                 ┌─────────────┐  ┌─────────────┐
                 │   Token     │  │  Set User   │
                 │Validation   │  │  Context    │
                 └─────────────┘  └─────────────┘
```

### Security Features

#### 1. JWT Token Security
- **Implementation**: Custom JWT with encryption (util.js:verifyEncryptedToken)
- **Storage**: Client-side cookies with expiration
- **Encryption**: Double-layer security with ACCESS_TOKEN_SECRET + ENCRYPTION_SECRET
- **Validation**: Token verification in auth middleware (auth.middleware.js:8-43)

#### 2. Password Security
- **Hashing**: Bcrypt with salt rounds (bcrypt@6.0.0)
- **Storage**: Hashed passwords in `password_hash` field (user.model.js:57-61)
- **Validation**: Password complexity rules via Joi validators

#### 3. Input Validation & Sanitization
- **Framework**: Joi schema validation (18.0.0)
- **Middleware**: validation-filter.middleware.js
- **Coverage**: Body, headers, parameters validation
- **Sanitization**: Automatic data type conversion and cleaning

```javascript
// Example validation implementation:
validationFilter(loginSchema, "body")  // Body validation
validationFilter(authHeaderSchema, "headers")  // Header validation  
validationFilter(paramShema, "param")  // Parameter validation
```

#### 4. Role-Based Access Control (RBAC)

##### Role Hierarchy
```
Super Admin (roleId: 500)
    ├── Organization Admin (roleId: TBD)
    └── Organization User (roleId: TBD)
```

- **Role Model** (role.model.js:15): `ENUM("super_admin", "org_admin", "org_user")`
- **Role Guard** (super-admin-guard.middleware.js:8): Restricts access to roleId === 500
- **User Relations** (user.model.js:26-33): User.roleId → Role.roleId foreign key

#### 5. API Security Measures

| Security Feature | Implementation | Location |
|-----------------|----------------|----------|
| **CORS Protection** | Express CORS middleware | index.js:15-21 |
| **Request Size Limit** | JSON body limit (1MB default) | index.js:14 |
| **Bearer Token Auth** | Authorization header parsing | auth.middleware.js:16-18 |
| **Rate Limiting** | Not implemented (Recommended) | - |
| **SQL Injection** | Sequelize ORM parameterization | All models |
| **XSS Protection** | Input validation + sanitization | validators/*.js |

#### 6. Database Security
- **Connection**: Secure MySQL connection with environment variables (database.js:6-21)
- **ORM Protection**: Sequelize prevents SQL injection through parameterized queries
- **Schema Validation**: Model-level constraints and data types
- **Soft Deletes**: `is_deleted` flag for data retention (user.model.js:62-67)

### Security Vulnerabilities & Recommendations

⚠️ **Current Security Issues:**

1. **Missing Rate Limiting**: No protection against brute force attacks
2. **Weak Error Handling**: Sensitive information in error messages
3. **Console Logging**: Sensitive data exposure (auth.controller.js:44)
4. **Global Error Handler**: Commented out (index.js:32-39)

✅ **Recommended Enhancements:**

```javascript
// 1. Add rate limiting
import rateLimit from "express-rate-limit";
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: "Too many login attempts"
});

// 2. Enable global error handler
app.use((err, req, res, next) => {
  logger.error("Unexpected error:" + err);
  res.status(500).json({ error: "Internal server error" });
});

// 3. Remove sensitive logging
// Remove: console.error("[ERROR] in login controller" + error?.message);
// Use:  logger.error("[ERROR] in login controller", { error: error?.message });
```

## 3. Roles and Responsibilities

### Database Role Architecture

Based on the role model (role.model.js), the system implements a three-tier role hierarchy:

#### 1. Super Admin (`super_admin`, roleId: 500)
**System-Level Responsibilities:**
- Complete system administration and configuration
- Organization lifecycle management (CRUD)
- Global user management across all organizations
- System-wide category management
- Role assignment and permission management
- System monitoring and maintenance

**API Access:**
- All `/api/organization/*` endpoints (protected by roleGuardMiddleware)
- User management endpoints (planned)
- System configuration endpoints
- All public and authenticated endpoints

#### 2. Organization Admin (`org_admin`)
**Organization-Level Responsibilities:**
- Organization-specific settings and configuration
- User management within assigned organization
- Category management for organization
- Post moderation and management
- Organization analytics and reporting
- Workspace activation and management

**API Access:**
- Organization-specific endpoints
- User management within organization
- Category CRUD for assigned organization
- Post management and moderation
- Organization analytics

#### 3. Organization User (`org_user`)
**Content-Level Responsibilities:**
- Create and manage own posts
- Interact with posts (likes, comments)
- View organization content
- Participate in organization activities
- Manage personal profile

**API Access:**
- Post creation and management
- Post interactions (likes, comments)
- Read access to organization categories
- Profile management
- Content browsing

### Permission Matrix

| Feature Category | Super Admin | Org Admin | Org User | API Endpoint |
|-----------------|-------------|-----------|----------|-------------|
| **Authentication** |
| Login | ❌ | ✅ | ✅ | `POST /api/auth/login` |
| Register | ❌ | ✅ | ✅ | `POST /api/auth/register` |
| Activate Account | ❌ | ✅ | ✅ | `POST /api/auth/activate` |
| Reset Password |  ✅ | ✅ | ✅ | `POST /api/auth/forget-password` |
| Refresh Token |  ✅ | ✅ | ✅ | `GET /api/auth/refresh-token` |
| **Organization Management** |
| Create Organization | ✅ | ❌ | ❌ | `POST /api/organization/` |
| List All Organizations | ✅ | ❌ | ❌ | `GET /api/organization/list` |
| Update Organization | ✅ | ✅* | ❌ | `PUT /api/organization/` |
| Delete Organization | ✅ | ❌ | ❌ | `DELETE /api/organization/:id` |
| Activate Organization | ✅ | ✅* | ❌ | `POST /api/organization/activate` |
| **Category Management** |
| Create Category | ✅ | ❌ | ❌ | `POST /api/organization/create-category` |
| Update Category | ✅ | ❌ | ❌ | `PUT /api/organization/update-category` |
| Delete Category | ✅ | ❌ | ❌ | `DELETE /api/organization/category/:id` |
| List Categories | ✅ | ✅ | ✅ | `GET /api/post/category-list` |
| Top Categories | ✅ | ❌  | ❌  | `GET /api/organization/top-category` |
| **Post Management** |
| Create Post | ❌ | ❌ | ✅ | `POST /api/post/` |
| Delete Post | ❌ | ❌ | ✅* | `DELETE /api/post/:postId` |
| Like/Unlike Post | ❌ | ❌ | ✅ | `GET /api/post/like/:postId` |
| Comment on Post | ❌ | ❌ | ✅ | `POST /api/post/comment` |
| View Post Details | ❌ | ❌ | ✅ | `GET /api/post/:postId` |
| View Post Interactions | ❌ | ❌ | ✅ | `GET /api/post/interactions` |
| List Posts by Category | ❌ | ❌ | ✅ | `GET /api/post/category/:categoryId` |
 ### Admin Questionnaire APIs (Org Admin only)
| Create Questionnaire               | ❌ | ✅ | ❌ | `POST /api/admin-questionnaire/create`               |
| Get All Questionnaires List        | ❌ | ✅ | ❌ | `GET /api/admin-questionnaire/list`                  |
| Get Questions by Category          | ❌ | ✅ | ❌ | `GET /api/admin-questionnaire/questions/:categoryId` |
| Get User Saved Questions Info      | ❌ | ✅ | ❌ | `GET /api/admin-questionnaire/saved-states`          |
| Get Users With Stats               | ❌ | ✅ | ❌ | `GET /api/admin-questionnaire/users-states`          |
| Get Assigned Users (Solved States) | ❌ | ✅ | ❌ | `GET /api/admin-questionnaire/solved-states`         |
| Get Selected Answer Info           | ❌ | ✅ | ❌ | `POST /api/admin-questionnaire/solved-questions`     |
 ## User Questionnaire APIs (User only)
| Get User Categories          | ❌  | ❌ | ✅    | `GET /api/user-questionnaire/categories` |
| Get User Questionnaires List | ❌  | ❌ | ✅    | `GET /api/user-questionnaire/list`       |
| Submit User Questions        | ❌  | ❌ | ✅    | `POST /api/user-questionnaire/submit`    |



*Limited to own organization/content

### Middleware Security Implementation

#### 1. Authentication Middleware (auth.middleware.js)
```javascript
// Applied to all protected routes
// Validates JWT token and sets req.user context
router.use("/organization", authMiddleware, ...)
router.use("/post", authMiddleware, ...)
```

#### 2. Role Guard Middleware (super-admin-guard.middleware.js)
```javascript
// Restricts organization management to super admins only
router.use("/organization", authMiddleware, roleGuardMiddleware, ...)
// Checks: req.user.roleId === 500
```

#### 3. Workspace Activation Middleware (org-activate.middleware.js)
```javascript
// Validates organization context for workspace operations
router.use("/workspaces", workspaceActivationMiddleware, ...)
```

### Service Layer Responsibilities

| Service | Primary Functions | Security Concerns |
|---------|------------------|-------------------|
| **auth.service.js** | • User authentication<br>• Token generation<br>• Password reset<br>• OTP management | • JWT security<br>• Password hashing<br>• Token expiration<br>• OTP validation |
| **organization.service.js** | • Organization CRUD<br>• Category management<br>• User assignments | • Role validation<br>• Data isolation<br>• Permission checks |
| **post.service.js** | • Post management<br>• Content moderation<br>• Interactions | • Content validation<br>• User authorization<br>• Data sanitization |
| **otp.service.js** | • OTP generation<br>• Email/SMS delivery<br>• Validation logic | • Random generation<br>• Expiration handling<br>• Rate limiting |
| **public.service.js** | • External integrations<br>• File uploads<br>• Notifications | • API key security<br>• File validation<br>• Service limits |

## 4. API Documentation

### Authentication Endpoints

#### POST /api/auth/login
**Purpose**: User authentication and token generation  
**Access**: Public  
**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```
**Response**:
```json
{
  "code": 200,
  "message": "Login successful",
  "data": {
    "accessToken": "encrypted.jwt.token",
    "user": {
      "userId": "uuid",
      "name": "John Doe",
      "email": "user@example.com",
      "roleId": 500,
      "organizationId": "uuid"
    }
  }
}
```

#### POST /api/auth/register
**Purpose**: New user registration  
**Access**: Public  
**Request Body**:
```json
{
  "name": "John Doe",
  "email": "user@example.com",
  "password": "securePassword123",
  "organizationId": "uuid"
}
```

#### POST /api/auth/activate
**Purpose**: Account activation via OTP  
**Access**: Public  
**Request Body**:
```json
{
  "email": "user@example.com",
  "otp": "123456",
  "newPassword": "newPassword123"
}
```

#### GET /api/auth/refresh-token
**Purpose**: JWT token refresh  
**Access**: Authenticated  
**Headers**: `Authorization: Bearer <token>`

#### POST /api/auth/forget-password
**Purpose**: Password reset initiation  
**Access**: Public  
**Request Body**:
```json
{
  "email": "user@example.com"
}
```

### Organization Management Endpoints

#### GET /api/organization/list
**Purpose**: List all organizations  
**Access**: Super Admin only  
**Response**:
```json
{
  "code": 200,
  "data": [
    {
      "organizationId": "uuid",
      "name": "Organization Name",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### POST /api/organization/
**Purpose**: Create new organization  
**Access**: Super Admin only  
**Request Body**:
```json
{
  "name": "New Organization",
  "description": "Organization description",
  "isActive": true
}
```

#### PUT /api/organization/
**Purpose**: Update organization details  
**Access**: Super Admin, Organization Admin (own org)  
**Request Body**:
```json
{
  "organizationId": "uuid",
  "name": "Updated Organization Name",
  "description": "Updated description"
}
```

#### DELETE /api/organization/:id
**Purpose**: Delete organization  
**Access**: Super Admin only  
**Parameters**: `id` - Organization UUID

#### POST /api/organization/activate
**Purpose**: Activate/deactivate organization  
**Access**: Super Admin, Organization Admin  
**Request Body**:
```json
{
  "organizationId": "uuid",
  "password": "adminPassword"
}
```

### Category Management Endpoints

#### POST /api/organization/create-category
**Purpose**: Create new category  
**Access**: Super Admin, Organization Admin  
**Request Body**:
```json
{
  "name": "Category Name",
  "description": "Category description",
  "organizationId": "uuid",
  "isActive": true
}
```

#### PUT /api/organization/update-category
**Purpose**: Update category details  
**Access**: Super Admin, Organization Admin  
**Request Body**:
```json
{
  "categoryId": "uuid",
  "name": "Updated Category",
  "description": "Updated description"
}
```

#### DELETE /api/organization/category/:id
**Purpose**: Delete category  
**Access**: Super Admin, Organization Admin  
**Parameters**: `id` - Category UUID

#### GET /api/organization/top-category
**Purpose**: Get top-performing categories  
**Access**: Authenticated users  
**Query Parameters**: 
- `limit` (optional): Number of results
- `organizationId` (optional): Filter by organization

### Post Management Endpoints

#### POST /api/post/
**Purpose**: Create new post  
**Access**: Authenticated users  
**Request Body**:
```json
{
  "content": "Post content",
  "categoryId": "uuid",
  "mediaUrls": ["url1", "url2"]
}
```

#### GET /api/post/:postId
**Purpose**: Get post details  
**Access**: Authenticated users  
**Parameters**: `postId` - Post UUID  
**Response**:
```json
{
  "code": 200,
  "data": {
    "postId": "uuid",
    "content": "Post content",
    "categoryId": "uuid",
    "createdBy": "uuid",
    "createdAt": "2024-01-01T00:00:00Z",
    "likes": 10,
    "comments": 5
  }
}
```

#### DELETE /api/post/:postId
**Purpose**: Delete post  
**Access**: Post owner, Organization Admin, Super Admin  
**Parameters**: `postId` - Post UUID

#### GET /api/post/like/:postId
**Purpose**: Like/unlike post  
**Access**: Authenticated users  
**Parameters**: `postId` - Post UUID

#### POST /api/post/comment
**Purpose**: Add comment to post  
**Access**: Authenticated users  
**Request Body**:
```json
{
  "postId": "uuid",
  "content": "Comment content"
}
```

#### GET /api/post/interactions
**Purpose**: Get user's post interactions  
**Access**: Authenticated users  
**Response**: List of user's likes and comments

#### GET /api/post/category-list
**Purpose**: List all categories  
**Access**: Authenticated users  
**Query Parameters**:
- `organizationId` (optional): Filter by organization
- `isActive` (optional): Filter by active status

#### GET /api/post/category/:categoryId
**Purpose**: Get posts by category  
**Access**: Authenticated users  
**Parameters**: `categoryId` - Category UUID  
**Query Parameters**:
- `page` (optional): Page number
- `limit` (optional): Results per page

### Error Response Format

All API endpoints follow a consistent error response format:

```json
{
  "code": 400,
  "message": "Validation error message",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

### Common HTTP Status Codes

| Status Code | Meaning | When Used |
|------------|---------|-----------|
| **200** | OK | Successful GET requests |
| **201** | Created | Successful POST requests |
| **400** | Bad Request | Validation errors, malformed requests |
| **401** | Unauthorized | Missing/invalid authentication token |
| **403** | Forbidden | Insufficient permissions for resource |
| **404** | Not Found | Resource not found |
| **422** | Unprocessable Entity | Business logic validation failures |
| **500** | Internal Server Error | Unexpected server errors |

## Summary

The LFB Backend Application is a robust Node.js-based API server with:

- **Scalable Architecture**: Clean layered architecture with proper separation of concerns
- **Advanced Security**: JWT authentication, role-based access control, input validation
- **Modern Technology**: Express.js 5, Sequelize ORM, MySQL database
- **External Integrations**: SendGrid, Twilio, AWS S3 for enhanced functionality

### Key Strengths
✅ **Comprehensive RBAC**: Three-tier role system with granular permissions  
✅ **Security-First Design**: Multiple layers of authentication and authorization  
✅ **Structured Logging**: Pino logger for production-ready monitoring  
✅ **Input Validation**: Joi schema validation for all endpoints  
✅ **Database Security**: ORM-based SQL injection prevention  
✅ **External Service Integration**: Email, SMS, and file storage capabilities  

### Areas for Enhancement
⚠️ **Rate Limiting**: Implement API rate limiting for security  
⚠️ **Error Handling**: Enable and enhance global error handler  
⚠️ **Logging Cleanup**: Remove sensitive console.log statements  
⚠️ **API Documentation**: Add OpenAPI/Swagger specification  
⚠️ **Testing**: Implement comprehensive unit and integration tests  
⚠️ **Monitoring**: Add health checks and performance monitoring  
⚠️ **Caching**: Implement Redis caching for improved performance  

### Security Score: 8/10
The backend implements strong security measures but needs rate limiting and error handling improvements for production readiness.