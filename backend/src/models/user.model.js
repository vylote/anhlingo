class User {
  constructor({
    id,
    username,
    email,
    password_hash,
    role,
    tier,
    experience_level,
    learning_purpose,
    created_at,
  }) {
    this.id = id;
    this.username = username;
    this.email = email;
    this.password_hash = password_hash;
    this.role = role || "STUDENT";
    this.tier = tier || null;
    this.experience_level = experience_level || null;
    this.learning_purpose = learning_purpose || null;
    this.created_at = created_at;
  }
  toJSON() {
    return {
      id: this.id,
      username: this.username,
      email: this.email,
      role: this.role,
      tier: this.tier,
      experience_level: this.experience_level,
      learning_purpose: this.learning_purpose,
      created_at: this.created_at,
    };
  }
}
module.exports = User;
