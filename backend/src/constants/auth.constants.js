const {
  passwordMinLength,
  passwordRequiredPattern,
  passwordRequirementText,
  usernameMinLength,
  usernameRequiredPattern,
  usernameRequirementText,
} = require("../../../shared/auth-policy.json");

const PASSWORD_REGEX = new RegExp(
  String.raw`${passwordRequiredPattern}[\s\S]{${passwordMinLength},}$`,
  "u",
);
const USERNAME_REGEX = new RegExp(
  String.raw`^(?=[\s\S]{${usernameMinLength},}$)${usernameRequiredPattern}(?![\s\S])`,
  "u",
);
const BCRYPT_SALT_ROUNDS = 10;

module.exports = {
  usernameMinLength,
  usernameRequirementText,
  USERNAME_REGEX,
  passwordMinLength,
  passwordRequirementText,
  PASSWORD_REGEX,
  BCRYPT_SALT_ROUNDS,
};
