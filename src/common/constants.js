export const CONSTANT_MESSAGE = {
  STATUS: {
    SUCCESS: "success",
    ERROR: "error",
  },
  AUTH: {
    AUTHENTICATION_SUCCESS: "Authentication success",
    AUTHENTICATION_FAILED: "Authentication failed",
    INTERNAL_SERVER_ERROR: "Internal server error",
  },
  MESSAGE: {
    SOMETHING_WENT_WRONG: "Something went wrong",
    SUCCESSFULLY_FETCHED: "Successfully fetched",
    SUCCESSFULLY_UPDATED: "Successfully updated",
    SUCCESSFULLY_CREATED: "Successfully created",
    SUCCESSFULLY_DELETED: "Successfully deleted",
    NOT_FOUND: "Resource Not Found.",
    ALREADY_EXIST: "Resource already exists",
    NAME_ALREADY_EXIST:"A category with this name already exists",
    UNEXPECTED_MESSAGE: "An error occurred while processing your request",
    INVALID_CREDENTIALS: "Invalid credentials",
    USER_NOT_FOUND: "User not found",
    LOGIN_SUCCESS: "Login successful",
    EMAIL_SENT: "Email sent successfully",
    OTP_SENT: "OTP sent successfully",
    OTP_SENT_FAILED: "Failed to send OTP",
    OTP_VERIFICATION_FAILED: "OTP verification failed",
    OTP_VERIFIED: "OTP verified successfully",
    INVALID_OTP: "Invalid OTP",
    AUTHORIZATION_HEADER_MISSING: "Authorization header is missing",
    TOKEN_MISSING: "Token is missing",
    USER_ACTIVATED: "You have Verified Successfully.",
    PASSWORD_UPDATED: "Password Updated Successfully!.",
    NEW_PASS_CANT_SAME: "New password cannot be the same as your old password",
    INVALID_USER:'Invalid user or user does not exist',

    NO_ACCESS: "You cannot access this resource",
    DOMAIN_ALREADY_EXIST: "Organization with this domain already exists",
    ORG_NOT_FOUND: "Organization not found",
    ORG_ACTIVATED: "Organization activated successfully",
    ORG_INACTIVE: '"Organization is not active"',
    EMAIL_EXIST: "Email already exists",


    USER_ALREADY_EXISTS: "User already exists",
    USER_REGISTER_BUT_INACTIVE:
      "Already registered (inactive), please verify OTP",
    USER_REGISTERED: "User registered successfully, please verify via OTP",
    ACCESS_TOKEN_REFRESH_SUCCESS: "Token refreshed successfully.",

    NOT_ACTIVE: "Organization is inactive or not found",
    NOT_ACTIVE_OR_NOT_FOUND: "User not found or inactive",
    USER_ALREADY_ACTIVE: "User is already active. Please log in.",

    LIKED_SUCCESSFULLY: "Post liked successfully",
    UNLIKE_SUCCESSFULLY: "Post unlike successfully",
    POST_NOT_FOUND_OR_NOT_IN_ORG:"Post not found or you do not have permission to access it.",
    CATEGORY_NOT_FOUND:"Category doesn't exists.",
    INVALID_TOKEN:'Invalid refresh token',
    EMAIL_MUST_BELONG_DOMAIN: "Email must belong to the organization's domain",
    USER_WITH_EMAIL_EXISTS:"User with this email already exists",
    ONLY_SUBMIT_PENDING_QUES:"You can only submit answers for active pending questions.",
    INVALID_OPTION:"Invalid option for question",
    ANSWER_SAVED:"Answers saved successfully.",
    PERMISSION_NOT_ACCESS: "Does not have permission to access this resource",
    ORGANIZATION_DOMAIN_UNAUTHORIZED: "Organization domain not authorized. Use a verified domain.",
    EMAIL_NOT_FOUND:"Email not found. Please check and try again.",
    MAX_TWO_DOMAINS_ALLOWED: "An organization can have a maximum of 2 domains only.",

    PROVIDE_VALID_CONTENTS_FOR_POST: "Please provide valid content for your post.",
    FILE_UPLOAD_FAILED:"Failed to upload the image. Please try again",
  
  },
  VALIDATION: {
    ERROR: "Validation error",
  },
};


export const ALLOWED_FILE = {
  imageFile: ['.jpg', '.jpeg', '.png', '.gif'],
  videoFile: ['.mp4', '.mov', '.avi'],
  audioFile: ['.mp3', '.wav', '.aac', '.m4a']
};

export const MAX_SIZE = {
  imageFile: 10 * 1024 * 1024,
  videoFile: 20 * 1024 * 1024,
  audioFile: 15 * 1024 * 1024
};